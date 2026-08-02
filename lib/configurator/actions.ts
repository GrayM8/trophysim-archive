"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import {
  createBuild,
  getProductsByIds,
  type ProductWithRefs,
} from "@/lib/configurator/queries";
import { createPriceAlert } from "@/lib/configurator/price-history";

const priceAlertSchema = z.object({
  productId: z.string().max(64),
  email: z.string().trim().email("That doesn't look like a valid email.").max(200),
  thresholdDollars: z.coerce
    .number()
    .min(1, "Enter a target price.")
    .max(100000, "That's above any price we track."),
  /** Honeypot — real users never fill this. */
  website: z.literal(""),
});

export type PriceAlertState = {
  status: "idle" | "success" | "error";
  message?: string;
  thresholdCents?: number;
};

export async function createPriceAlertAction(
  _prev: PriceAlertState,
  formData: FormData,
): Promise<PriceAlertState> {
  const parsed = priceAlertSchema.safeParse({
    productId: formData.get("productId"),
    email: formData.get("email"),
    thresholdDollars: formData.get("threshold"),
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the form and try again.",
    };
  }

  const [product] = await getProductsByIds([parsed.data.productId]);
  if (!product) return { status: "error", message: "Product not found." };

  const thresholdCents = Math.round(parsed.data.thresholdDollars * 100);
  await createPriceAlert({
    productId: product.id,
    email: parsed.data.email,
    thresholdCents,
  });
  return { status: "success", thresholdCents };
}

const idListSchema = z.array(z.string().max(64)).max(40);

/**
 * Resolve build ids (from the client's localStorage) to full products so
 * client widgets can run the compatibility engine against static pages.
 */
export async function fetchBuildProducts(
  ids: string[],
): Promise<ProductWithRefs[]> {
  const parsed = idListSchema.safeParse(ids);
  if (!parsed.success) return [];
  return getProductsByIds(parsed.data);
}

const publishSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]{4,20}$/),
  title: z
    .string()
    .trim()
    .min(3, "Give the build a title (at least 3 characters).")
    .max(80, "Keep the title under 80 characters."),
  description: z.string().trim().max(1000, "Keep it under 1,000 characters.").optional(),
});

export type PublishResult = { ok: true } | { ok: false; error: string };

/** Owner-only: publish a saved build to the public Completed Builds gallery. */
export async function publishBuild(input: {
  slug: string;
  title: string;
  description?: string;
}): Promise<PublishResult> {
  const parsed = publishSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the form and try again.",
    };
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in to publish builds." };

  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, parsed.data.slug),
  });
  if (!build) return { ok: false, error: "Build not found." };
  if (build.userId !== session.user.id) {
    return { ok: false, error: "Only the build's owner can publish it." };
  }

  await db
    .update(schema.builds)
    .set({
      name: parsed.data.title,
      description: parsed.data.description || null,
      publishedAt: build.publishedAt ?? new Date(),
    })
    .where(eq(schema.builds.id, build.id));

  revalidatePath("/builds");
  revalidatePath(`/builds/${build.slug}`);
  return { ok: true };
}

/** Owner or admin (moderation): remove a build from the public gallery. */
export async function unpublishBuild(slug: string): Promise<PublishResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, slug),
  });
  if (!build) return { ok: false, error: "Build not found." };
  const isOwner = build.userId === session.user.id;
  const isAdmin = session.user.role === "admin";
  if (!isOwner && !isAdmin) {
    return { ok: false, error: "Not allowed." };
  }

  await db
    .update(schema.builds)
    .set({ publishedAt: null })
    .where(eq(schema.builds.id, build.id));

  revalidatePath("/builds");
  revalidatePath(`/builds/${build.slug}`);
  return { ok: true };
}

const saveBuildSchema = z.object({
  productIds: z.array(z.string().max(64)).min(1).max(40),
  name: z.string().trim().max(80).optional(),
  source: z.string().trim().max(64).optional(),
});

export type SaveBuildResult =
  | { ok: true; slug: string }
  | { ok: false; error: string };

export async function saveBuild(input: {
  productIds: string[];
  name?: string;
  source?: string;
}): Promise<SaveBuildResult> {
  const parsed = saveBuildSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "That build doesn't look right — try again." };
  }

  // Only persist ids that actually exist; an empty result means garbage input.
  const products = await getProductsByIds(parsed.data.productIds);
  if (products.length === 0) {
    return { ok: false, error: "No valid parts in this build." };
  }

  // Attach the build to the signed-in user, if any (anonymous is fine).
  const session = await auth.api.getSession({ headers: await headers() });

  const build = await createBuild({
    items: products.map((p) => ({ productId: p.id, quantity: 1 })),
    name: parsed.data.name,
    source: parsed.data.source,
    userId: session?.user.id,
  });
  return { ok: true, slug: build.slug };
}
