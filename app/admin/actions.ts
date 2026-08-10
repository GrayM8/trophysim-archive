"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/configurator/catalog-cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import type { Platform, SpecField, SpecValues } from "@/lib/configurator/types";
import { recordPricePoint } from "@/lib/configurator/price-history";
import {
  deleteComment,
  deleteReview,
  unpublishBuild,
} from "@/lib/configurator/actions";

/* ------------------------------------------------------------------ */
/* Shared action state (house pattern — see app/contact/actions.ts)   */
/* ------------------------------------------------------------------ */

export type AdminActionState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string | string[]>;
};

/* ------------------------------------------------------------------ */
/* Auth — every action re-checks; actions are public endpoints        */
/* ------------------------------------------------------------------ */

async function isAdmin(): Promise<boolean> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    return Boolean(session && session.user.role === "admin");
  } catch (err) {
    console.error("[configurator-admin] session check failed:", err);
    return false;
  }
}

function notAuthorized(): AdminActionState {
  return { ok: false, error: "Not authorized. Please sign in again." };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PLATFORM_VALUES = ["pc", "ps", "xbox"] as const;
const STATUS_VALUES = ["draft", "active", "discontinued"] as const;

function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as { code?: unknown; cause?: { code?: unknown } };
  return e.code === "23505" || e.cause?.code === "23505";
}

function fieldErrorsFromZod(issues: z.ZodError["issues"]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0]?.toString() ?? "form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

/* ------------------------------------------------------------------ */
/* Product parsing                                                    */
/* ------------------------------------------------------------------ */

const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter a product name.")
    .max(200, "Keep the name under 200 characters."),
  slug: z
    .string()
    .trim()
    .min(2, "Please enter a slug.")
    .max(200, "Keep the slug under 200 characters.")
    .regex(KEBAB, "Use kebab-case: lowercase letters, numbers, hyphens."),
  brandId: z.string().trim().min(1, "Pick a brand."),
  status: z.enum(STATUS_VALUES, { message: "Pick a status." }),
  msrp: z
    .string()
    .trim()
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), {
      message: "Enter the MSRP in dollars, e.g. 599.99.",
    }),
  imageUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || URL.canParse(v), {
      message: "Enter a full URL (https://…).",
    }),
  description: z
    .string()
    .trim()
    .max(4000, "Keep the description under 4,000 characters."),
});

type ParsedProduct = {
  name: string;
  slug: string;
  brandId: string;
  status: (typeof STATUS_VALUES)[number];
  msrpCents: number | null;
  imageUrl: string | null;
  description: string | null;
  platforms: Platform[];
  specs: SpecValues;
};

/** Snapshot everything the form posted so the client can re-render it on error. */
function collectProductValues(
  formData: FormData,
  specFields: SpecField[],
): Record<string, string | string[]> {
  const values: Record<string, string | string[]> = {};
  for (const key of ["name", "slug", "brandId", "status", "msrp", "imageUrl", "description"]) {
    values[key] = String(formData.get(key) ?? "");
  }
  values.platforms = formData.getAll("platforms").map(String);
  for (const f of specFields) {
    const name = `spec_${f.key}`;
    values[name] =
      f.type === "multiselect"
        ? formData.getAll(name).map(String)
        : String(formData.get(name) ?? "");
  }
  return values;
}

/** Parse spec inputs (named spec_<key>) according to the category's specFields. */
function parseSpecs(
  specFields: SpecField[],
  formData: FormData,
): { specs: SpecValues; errors: Record<string, string> } {
  const specs: SpecValues = {};
  const errors: Record<string, string> = {};
  for (const f of specFields) {
    const name = `spec_${f.key}`;
    if (f.type === "multiselect") {
      const allowed = f.options ?? [];
      const vals = formData
        .getAll(name)
        .map(String)
        .filter((v) => allowed.includes(v));
      if (vals.length > 0) specs[f.key] = vals;
      else if (f.required) errors[name] = `${f.label} is required.`;
      continue;
    }
    const raw = String(formData.get(name) ?? "").trim();
    if (raw === "") {
      if (f.required) errors[name] = `${f.label} is required.`;
      continue;
    }
    switch (f.type) {
      case "number": {
        const n = Number(raw);
        if (!Number.isFinite(n)) {
          errors[name] = `${f.label} must be a number.`;
          continue;
        }
        specs[f.key] = n;
        break;
      }
      case "boolean":
        specs[f.key] = raw === "true";
        break;
      case "select": {
        if (f.options && !f.options.includes(raw)) {
          errors[name] = `${f.label}: pick one of the listed options.`;
          continue;
        }
        specs[f.key] = raw;
        break;
      }
      default:
        specs[f.key] = raw.slice(0, 500);
    }
  }
  return { specs, errors };
}

function parseProductForm(
  formData: FormData,
  specFields: SpecField[],
):
  | { ok: true; data: ParsedProduct; values: Record<string, string | string[]> }
  | { ok: false; state: AdminActionState } {
  const values = collectProductValues(formData, specFields);

  const parsed = productSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    brandId: String(formData.get("brandId") ?? ""),
    status: String(formData.get("status") ?? ""),
    msrp: String(formData.get("msrp") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    description: String(formData.get("description") ?? ""),
  });

  const fieldErrors: Record<string, string> = parsed.success
    ? {}
    : fieldErrorsFromZod(parsed.error.issues);

  const platforms = formData
    .getAll("platforms")
    .map(String)
    .filter((p): p is Platform => (PLATFORM_VALUES as readonly string[]).includes(p));
  if (platforms.length === 0 && !fieldErrors.platforms) {
    fieldErrors.platforms = "Pick at least one platform.";
  }

  const { specs, errors: specErrors } = parseSpecs(specFields, formData);
  for (const [k, v] of Object.entries(specErrors)) {
    if (!fieldErrors[k]) fieldErrors[k] = v;
  }

  if (!parsed.success || Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      state: {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors,
        values,
      },
    };
  }

  const d = parsed.data;
  return {
    ok: true,
    values,
    data: {
      name: d.name,
      slug: d.slug,
      brandId: d.brandId,
      status: d.status,
      msrpCents: d.msrp === "" ? null : Math.round(Number(d.msrp) * 100),
      imageUrl: d.imageUrl === "" ? null : d.imageUrl,
      description: d.description === "" ? null : d.description,
      platforms,
      specs,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Product actions                                                    */
/* ------------------------------------------------------------------ */

export async function createProduct(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const category = await db.query.categories.findFirst({
    where: eq(schema.categories.id, categoryId),
  });
  if (!category) {
    return { ok: false, error: "Unknown category — go back and start from a New-product link." };
  }

  const result = parseProductForm(formData, category.specFields);
  if (!result.ok) return result.state;

  const id = `prod_${nanoid()}`;
  try {
    await db.insert(schema.products).values({
      id,
      slug: result.data.slug,
      categoryId: category.id,
      brandId: result.data.brandId,
      name: result.data.name,
      status: result.data.status,
      msrpCents: result.data.msrpCents,
      imageUrl: result.data.imageUrl,
      description: result.data.description,
      platforms: result.data.platforms,
      specs: result.data.specs,
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return {
        ok: false,
        error: "That slug is already in use — slugs must be unique.",
        fieldErrors: { slug: "Already in use." },
        values: result.values,
      };
    }
    console.error("[configurator-admin] createProduct failed:", err);
    return {
      ok: false,
      error: "Something went wrong saving the product. Please try again.",
      values: result.values,
    };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  redirect(`/admin/products/${id}`);
}

export async function updateProduct(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const productId = String(formData.get("productId") ?? "");
  const existing = await db.query.products.findFirst({
    where: eq(schema.products.id, productId),
  });
  if (!existing) return { ok: false, error: "Product not found." };

  // Category is immutable after creation — always parse against the stored one.
  const category = await db.query.categories.findFirst({
    where: eq(schema.categories.id, existing.categoryId),
  });
  if (!category) return { ok: false, error: "This product's category no longer exists." };

  const result = parseProductForm(formData, category.specFields);
  if (!result.ok) return result.state;

  try {
    await db
      .update(schema.products)
      .set({
        slug: result.data.slug,
        brandId: result.data.brandId,
        name: result.data.name,
        status: result.data.status,
        msrpCents: result.data.msrpCents,
        imageUrl: result.data.imageUrl,
        description: result.data.description,
        platforms: result.data.platforms,
        specs: result.data.specs,
        updatedAt: new Date(),
      })
      .where(eq(schema.products.id, productId));
  } catch (err) {
    if (isUniqueViolation(err)) {
      return {
        ok: false,
        error: "That slug is already in use — slugs must be unique.",
        fieldErrors: { slug: "Already in use." },
        values: result.values,
      };
    }
    console.error("[configurator-admin] updateProduct failed:", err);
    return {
      ok: false,
      error: "Something went wrong saving the product. Please try again.",
      values: result.values,
    };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  return { ok: true };
}

export async function deleteProduct(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const productId = String(formData.get("productId") ?? "");
  const confirm = String(formData.get("confirm") ?? "").trim();
  if (confirm !== "DELETE") {
    return { ok: false, error: "Type DELETE (all caps) to confirm." };
  }

  const referencing = await buildsReferencing([productId]);
  if (referencing.length > 0) {
    return {
      ok: false,
      error: `Blocked: this product appears in saved builds (${referencing.join(", ")}). Discontinue it instead.`,
    };
  }

  try {
    // Offers cascade via the FK.
    await db.delete(schema.products).where(eq(schema.products.id, productId));
  } catch (err) {
    console.error("[configurator-admin] deleteProduct failed:", err);
    return { ok: false, error: "Something went wrong deleting the product." };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  redirect("/admin/catalog");
}

/** Slugs of builds whose items jsonb references any of these product ids (max 5). */
async function buildsReferencing(productIds: string[]): Promise<string[]> {
  if (productIds.length === 0) return [];
  const inList = sql.join(
    productIds.map((id) => sql`${id}`),
    sql`, `,
  );
  const rows = await db
    .select({ slug: schema.builds.slug })
    .from(schema.builds)
    .where(
      sql`exists (select 1 from jsonb_array_elements(${schema.builds.items}) e where e->>'productId' in (${inList}))`,
    )
    .limit(5);
  return rows.map((r) => r.slug);
}

const BULK_ACTIONS = ["activate", "draft", "discontinue", "delete"] as const;
export type BulkProductAction = (typeof BULK_ACTIONS)[number];

export async function bulkProductAction(
  ids: string[],
  action: BulkProductAction,
): Promise<{ ok: boolean; error?: string; affected?: number }> {
  if (!(await isAdmin())) return { ok: false, error: "Not authorized. Please sign in again." };
  if (!BULK_ACTIONS.includes(action)) return { ok: false, error: "Unknown action." };
  const clean = Array.isArray(ids)
    ? [...new Set(ids.filter((id) => typeof id === "string" && id.length > 0 && id.length < 100))]
    : [];
  if (clean.length === 0) return { ok: false, error: "Nothing selected." };
  if (clean.length > 200) return { ok: false, error: "Select at most 200 products at once." };

  try {
    if (action === "delete") {
      // Offers, reviews, price points, and alerts cascade via FKs — but
      // builds reference products by id inside jsonb with no FK, so deleting
      // a referenced product silently guts saved builds and guide pages.
      // Block the delete instead (mirrors deleteBuild's guide guard).
      const referencing = await buildsReferencing(clean);
      if (referencing.length > 0) {
        return {
          ok: false,
          error: `Blocked: selected products appear in saved builds (${referencing.join(", ")}${referencing.length >= 5 ? ", …" : ""}). Discontinue them instead.`,
        };
      }
      await db.delete(schema.products).where(inArray(schema.products.id, clean));
    } else {
      const status =
        action === "activate" ? "active" : action === "draft" ? "draft" : "discontinued";
      await db
        .update(schema.products)
        .set({ status, updatedAt: new Date() })
        .where(inArray(schema.products.id, clean));
    }
  } catch (err) {
    console.error("[configurator-admin] bulkProductAction failed:", err);
    return { ok: false, error: "Something went wrong applying the bulk action." };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  return { ok: true, affected: clean.length };
}

/* ------------------------------------------------------------------ */
/* Offer actions                                                      */
/* ------------------------------------------------------------------ */

const offerSchema = z.object({
  vendor: z
    .string()
    .trim()
    .min(2, "Enter the vendor name.")
    .max(120, "Keep the vendor name under 120 characters."),
  url: z
    .string()
    .trim()
    .refine((v) => URL.canParse(v), {
      message: "Enter the full product URL (https://…).",
    }),
  price: z
    .string()
    .trim()
    .refine((v) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0, {
      message: "Enter the price in dollars, e.g. 599.99.",
    }),
});

export async function createOffer(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const productId = String(formData.get("productId") ?? "");
  const values: Record<string, string | string[]> = {
    vendor: String(formData.get("vendor") ?? ""),
    url: String(formData.get("url") ?? ""),
    price: String(formData.get("price") ?? ""),
    inStock: formData.get("inStock") != null ? "on" : "",
  };

  const parsed = offerSchema.safeParse({
    vendor: values.vendor,
    url: values.url,
    price: values.price,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
      values,
    };
  }

  const product = await db.query.products.findFirst({
    where: eq(schema.products.id, productId),
  });
  if (!product) return { ok: false, error: "Product not found." };

  const priceCents = Math.round(Number(parsed.data.price) * 100);
  try {
    await db.insert(schema.offers).values({
      id: `offer_${nanoid()}`,
      productId,
      vendor: parsed.data.vendor,
      url: parsed.data.url,
      priceCents,
      inStock: values.inStock === "on",
    });
    // Every offer edit is a price-history data point (phase 1 tracking).
    await recordPricePoint({
      productId,
      vendor: parsed.data.vendor,
      priceCents,
      inStock: values.inStock === "on",
    });
  } catch (err) {
    console.error("[configurator-admin] createOffer failed:", err);
    return { ok: false, error: "Something went wrong saving the offer.", values };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  return { ok: true };
}

export async function deleteOffer(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const offerId = String(formData.get("offerId") ?? "");
  try {
    await db.delete(schema.offers).where(eq(schema.offers.id, offerId));
  } catch (err) {
    console.error("[configurator-admin] deleteOffer failed:", err);
    return { ok: false, error: "Something went wrong deleting the offer." };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Guide actions                                                      */
/* ------------------------------------------------------------------ */

const guideSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, "Enter a slug, e.g. trophy-premium-build.")
    .max(60, "Keep the slug under 60 characters.")
    .regex(KEBAB, "Use kebab-case: lowercase letters, numbers, hyphens."),
  title: z.string().trim().min(3, "Enter a title.").max(120),
  tier: z.string().trim().max(60).optional().or(z.literal("")),
  blurb: z
    .string()
    .trim()
    .min(10, "Write a short blurb — it shows on the guide card.")
    .max(2000, "Keep the blurb under 2,000 characters."),
  buildSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]{4,20}$/, "Paste a build slug from a /builds/… permalink."),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

function guideValues(formData: FormData): Record<string, string | string[]> {
  return {
    slug: String(formData.get("slug") ?? ""),
    title: String(formData.get("title") ?? ""),
    tier: String(formData.get("tier") ?? ""),
    blurb: String(formData.get("blurb") ?? ""),
    buildSlug: String(formData.get("buildSlug") ?? ""),
    sortOrder: String(formData.get("sortOrder") ?? "0"),
    published: formData.get("published") != null ? "on" : "",
  };
}

type GuideParseResult =
  | { error: AdminActionState }
  | {
      error?: never;
      data: z.infer<typeof guideSchema>;
      build: typeof schema.builds.$inferSelect;
      values: Record<string, string | string[]>;
      published: boolean;
    };

async function parseGuide(formData: FormData): Promise<GuideParseResult> {
  const values = guideValues(formData);
  const parsed = guideSchema.safeParse({
    slug: values.slug,
    title: values.title,
    tier: values.tier,
    blurb: values.blurb,
    buildSlug: values.buildSlug,
    sortOrder: values.sortOrder,
  });
  if (!parsed.success) {
    return {
      error: {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors: fieldErrorsFromZod(parsed.error.issues),
        values,
      } satisfies AdminActionState,
    };
  }
  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, parsed.data.buildSlug),
  });
  if (!build) {
    return {
      error: {
        ok: false,
        error: "No build with that slug — save it in the builder first.",
        fieldErrors: { buildSlug: "Build not found." },
        values,
      } satisfies AdminActionState,
    };
  }
  return { data: parsed.data, build, values, published: values.published === "on" };
}

export async function createGuide(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();
  const result = await parseGuide(formData);
  if (result.error) return result.error;

  try {
    await db.insert(schema.guides).values({
      id: `guide_${nanoid()}`,
      slug: result.data.slug,
      title: result.data.title,
      tier: result.data.tier || null,
      blurb: result.data.blurb,
      buildId: result.build.id,
      sortOrder: result.data.sortOrder,
      published: result.published,
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return {
        ok: false,
        error: "That slug is already in use — slugs must be unique.",
        fieldErrors: { slug: "Already in use." },
        values: result.values,
      };
    }
    console.error("[configurator-admin] createGuide failed:", err);
    return { ok: false, error: "Something went wrong saving the guide.", values: result.values };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  redirect("/admin/guides");
}

export async function updateGuide(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();
  const guideId = String(formData.get("guideId") ?? "");
  const result = await parseGuide(formData);
  if (result.error) return result.error;

  try {
    await db
      .update(schema.guides)
      .set({
        slug: result.data.slug,
        title: result.data.title,
        tier: result.data.tier || null,
        blurb: result.data.blurb,
        buildId: result.build.id,
        sortOrder: result.data.sortOrder,
        published: result.published,
        updatedAt: new Date(),
      })
      .where(eq(schema.guides.id, guideId));
  } catch (err) {
    if (isUniqueViolation(err)) {
      return {
        ok: false,
        error: "That slug is already in use — slugs must be unique.",
        fieldErrors: { slug: "Already in use." },
        values: result.values,
      };
    }
    console.error("[configurator-admin] updateGuide failed:", err);
    return { ok: false, error: "Something went wrong saving the guide.", values: result.values };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  return { ok: true };
}

export async function deleteGuide(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();
  const guideId = String(formData.get("guideId") ?? "");
  try {
    await db.delete(schema.guides).where(eq(schema.guides.id, guideId));
  } catch (err) {
    console.error("[configurator-admin] deleteGuide failed:", err);
    return { ok: false, error: "Something went wrong deleting the guide." };
  }
  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  redirect("/admin/guides");
}

/* ------------------------------------------------------------------ */
/* Brand actions                                                      */
/* ------------------------------------------------------------------ */

const brandSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2, "Enter a slug id, e.g. moza.")
    .max(60, "Keep the id under 60 characters.")
    .regex(KEBAB, "Use kebab-case: lowercase letters, numbers, hyphens."),
  name: z
    .string()
    .trim()
    .min(2, "Enter the brand name.")
    .max(120, "Keep the name under 120 characters."),
  websiteUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || URL.canParse(v), {
      message: "Enter a full URL (https://…).",
    }),
});

export async function createBrand(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const values: Record<string, string | string[]> = {
    id: String(formData.get("id") ?? ""),
    name: String(formData.get("name") ?? ""),
    websiteUrl: String(formData.get("websiteUrl") ?? ""),
  };

  const parsed = brandSchema.safeParse({
    id: values.id,
    name: values.name,
    websiteUrl: values.websiteUrl,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
      values,
    };
  }

  try {
    await db.insert(schema.brands).values({
      id: parsed.data.id,
      name: parsed.data.name,
      websiteUrl: parsed.data.websiteUrl === "" ? null : parsed.data.websiteUrl,
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return {
        ok: false,
        error: "A brand with that id already exists.",
        fieldErrors: { id: "Already in use." },
        values,
      };
    }
    console.error("[configurator-admin] createBrand failed:", err);
    return { ok: false, error: "Something went wrong saving the brand.", values };
  }

  revalidatePath("/", "layout");
  updateTag(CATALOG_TAG); // expire /builder's cached catalog immediately
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Report moderation                                                  */
/* ------------------------------------------------------------------ */

export type ModerationResult = { ok: boolean; error?: string };

/** Dismiss a report — deletes the report row, leaves the content up. */
export async function dismissReport(reportId: string): Promise<ModerationResult> {
  if (!(await isAdmin())) return notAuthorized();

  const id = String(reportId ?? "");
  if (!id) return { ok: false, error: "Report not found." };

  try {
    await db.delete(schema.reports).where(eq(schema.reports.id, id));
  } catch (err) {
    console.error("[configurator-admin] dismissReport failed:", err);
    return { ok: false, error: "Something went wrong dismissing the report." };
  }

  revalidatePath("/admin/reports");
  return { ok: true };
}

/**
 * Act on a report: delete the reported comment/review (or unpublish the
 * reported build) via the existing admin-capable actions, then clear every
 * report pointing at that target — once the content is gone, sibling reports
 * from other users are moot.
 */
export async function removeReportedContent(
  reportId: string,
): Promise<ModerationResult> {
  if (!(await isAdmin())) return notAuthorized();

  const report = await db.query.reports.findFirst({
    where: eq(schema.reports.id, String(reportId ?? "")),
  });
  if (!report) return { ok: false, error: "Report not found." };

  // The lib/configurator actions re-check the session themselves (admins
  // pass) and revalidate the public pages the content lived on. A target
  // that's already gone is fine — we just clear the stale report rows.
  if (report.targetType === "comment") {
    const exists = await db.query.comments.findFirst({
      where: eq(schema.comments.id, report.targetId),
      columns: { id: true },
    });
    if (exists) {
      const result = await deleteComment(report.targetId);
      if (!result.ok) return result;
    }
  } else if (report.targetType === "review") {
    const exists = await db.query.reviews.findFirst({
      where: eq(schema.reviews.id, report.targetId),
      columns: { id: true },
    });
    if (exists) {
      const result = await deleteReview(report.targetId);
      if (!result.ok) return result;
    }
  } else {
    const build = await db.query.builds.findFirst({
      where: eq(schema.builds.id, report.targetId),
      columns: { slug: true, publishedAt: true },
    });
    if (build && build.publishedAt) {
      const result = await unpublishBuild(build.slug);
      if (!result.ok) return result;
    }
  }

  try {
    await db
      .delete(schema.reports)
      .where(
        and(
          eq(schema.reports.targetType, report.targetType),
          eq(schema.reports.targetId, report.targetId),
        ),
      );
  } catch (err) {
    console.error("[configurator-admin] removeReportedContent failed:", err);
    return { ok: false, error: "Content handled, but clearing the report failed." };
  }

  revalidatePath("/admin/reports");
  return { ok: true };
}
