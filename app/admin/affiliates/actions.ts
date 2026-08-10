"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { reportError } from "@/lib/error-tracking";
import type { AdminActionState } from "@/app/admin/actions";

/**
 * Affiliate program tracker actions.
 *
 * The catalog has 90 brands and zero affiliate offers — every price on the
 * site is MSRP. These rows are the work queue that closes that gap, worked
 * by agents (research) and humans (applying, signing, tax identity).
 *
 * Same house shape as app/admin/actions.ts: `(prev, formData)` action state,
 * every action re-checks the session (server actions are public endpoints —
 * the /admin layout guard does NOT protect them), nanoid ids.
 */

export type { AdminActionState };

const SCOPE = "affiliate-admin";

/* ------------------------------------------------------------------ */
/* Auth — every action re-checks; actions are public endpoints        */
/* ------------------------------------------------------------------ */

async function isAdmin(): Promise<boolean> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    return Boolean(session && session.user.role === "admin");
  } catch (err) {
    await reportError(err, { scope: SCOPE, action: "session check" });
    return false;
  }
}

function notAuthorized(): AdminActionState {
  return { ok: false, error: "Not authorized. Please sign in again." };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function fieldErrorsFromZod(issues: z.ZodError["issues"]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0]?.toString() ?? "form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

/** "" → null, so empty inputs don't write empty strings into nullable columns. */
function nullable(v: string): string | null {
  const t = v.trim();
  return t === "" ? null : t;
}

/* ------------------------------------------------------------------ */
/* Parsing                                                            */
/* ------------------------------------------------------------------ */

/**
 * Enum values the DB accepts. The client renders its own labelled option
 * lists (a "use server" module can only export async functions, so the
 * arrays can't be shared) — this is the authority, and anything the client
 * posts is re-validated here.
 */
const KIND_VALUES = ["direct", "network", "marketplace"] as const;
const STATUS_VALUES = [
  "not_started",
  "researching",
  "ready_to_apply",
  "applied",
  "pending",
  "approved",
  "live",
  "rejected",
  "no_program",
] as const;
const BLOCKED_VALUES = ["agent", "human"] as const;

/** Statuses that mean the application is in (or past) a submitted state. */
const APPLIED_STATUSES: readonly string[] = ["applied", "pending", "approved", "live"];
/** Statuses that mean we're through the gate. */
const APPROVED_STATUSES: readonly string[] = ["approved", "live"];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAILISH = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const urlish = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || URL.canParse(v), {
      message: `Enter a full ${label} URL (https://…).`,
    });

const text = (max: number, label: string) =>
  z.string().trim().max(max, `Keep ${label} under ${max.toLocaleString()} characters.`);

const programSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the program name, e.g. Fanatec.")
    .max(120, "Keep the name under 120 characters."),
  kind: z.enum(KIND_VALUES, { message: "Pick direct, network, or marketplace." }),
  network: text(120, "the network"),
  status: z.enum(STATUS_VALUES, { message: "Pick a status." }),
  blockedOn: z.enum(BLOCKED_VALUES, { message: "Pick who this is waiting on." }),
  owner: text(120, "the owner"),
  nextAction: text(500, "the next action"),
  dueAt: z
    .string()
    .trim()
    .refine((v) => v === "" || ISO_DATE.test(v), { message: "Pick a date." }),
  signupUrl: urlish("signup"),
  programUrl: urlish("program"),
  contactEmail: z
    .string()
    .trim()
    .refine((v) => v === "" || EMAILISH.test(v), {
      message: "That doesn't look like a valid email.",
    }),
  contactName: text(120, "the contact name"),
  commissionNote: text(500, "the commission note"),
  cookieDays: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === "" ||
        (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 3650),
      { message: "Enter the cookie window in days, e.g. 30." },
    ),
  payoutNote: text(500, "the payout note"),
  restrictions: text(1000, "restrictions"),
  linkFormat: text(500, "the link format"),
  publisherId: text(120, "the publisher id"),
  feedUrl: urlish("feed"),
  feedNote: text(500, "the feed note"),
  notes: text(4000, "notes"),
});

/** Always posted — the fields in the form's open section. */
type ParsedProgram = {
  name: string;
  kind: (typeof KIND_VALUES)[number];
  network: string | null;
  brandIds: string[];
  status: (typeof STATUS_VALUES)[number];
  blockedOn: (typeof BLOCKED_VALUES)[number];
  owner: string | null;
  nextAction: string | null;
  dueAt: Date | null;
};

/**
 * The research/integration block. It lives inside an <Expand>, which
 * UNMOUNTS its children when collapsed — so those inputs are simply absent
 * from a save made with the panel shut. Writing them anyway would blank
 * every researched field on an unrelated status change, so the form posts a
 * `detailsPresent` sentinel from inside the panel and these columns are only
 * written when it comes back.
 */
type ParsedDetails = {
  signupUrl: string | null;
  programUrl: string | null;
  contactEmail: string | null;
  contactName: string | null;
  commissionNote: string | null;
  cookieDays: number | null;
  payoutNote: string | null;
  restrictions: string | null;
  linkFormat: string | null;
  publisherId: string | null;
  hasProductFeed: boolean | null;
  feedUrl: string | null;
  feedNote: string | null;
  adapterImplemented: boolean;
  notes: string | null;
};

const TEXT_KEYS = [
  "name",
  "kind",
  "network",
  "status",
  "blockedOn",
  "owner",
  "nextAction",
  "dueAt",
  "signupUrl",
  "programUrl",
  "contactEmail",
  "contactName",
  "commissionNote",
  "cookieDays",
  "payoutNote",
  "restrictions",
  "linkFormat",
  "publisherId",
  "hasProductFeed",
  "feedUrl",
  "feedNote",
  "notes",
] as const;

/** Snapshot everything the form posted so the client can re-render it on error. */
function collectValues(formData: FormData): Record<string, string | string[]> {
  const values: Record<string, string | string[]> = {};
  for (const key of TEXT_KEYS) values[key] = String(formData.get(key) ?? "");
  values.brandIds = formData.getAll("brandIds").map(String);
  values.adapterImplemented = formData.get("adapterImplemented") != null ? "on" : "";
  return values;
}

async function knownBrandIds(): Promise<Set<string>> {
  const rows = await db.select({ id: schema.brands.id }).from(schema.brands);
  return new Set(rows.map((r) => r.id));
}

type ProgramParseResult =
  | {
      ok: true;
      data: ParsedProgram;
      /** null when the research panel was collapsed — leave those columns be. */
      details: ParsedDetails | null;
      values: Record<string, string | string[]>;
    }
  | { ok: false; state: AdminActionState };

async function parseProgramForm(formData: FormData): Promise<ProgramParseResult> {
  const values = collectValues(formData);

  const parsed = programSchema.safeParse(
    Object.fromEntries(TEXT_KEYS.filter((k) => k !== "hasProductFeed").map((k) => [k, values[k]])),
  );
  if (!parsed.success) {
    return {
      ok: false,
      state: {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors: fieldErrorsFromZod(parsed.error.issues),
        values,
      },
    };
  }

  // Brand links are the revenue join — keep only ids that still exist. The
  // checkbox list is generated from the brands table, so a stale id means
  // the brand was deleted between page load and submit.
  const known = await knownBrandIds();
  const brandIds = [
    ...new Set((values.brandIds as string[]).filter((id) => known.has(id))),
  ];

  const d = parsed.data;
  const feed = String(values.hasProductFeed ?? "");

  return {
    ok: true,
    values,
    data: {
      name: d.name,
      kind: d.kind,
      network: nullable(d.network),
      brandIds,
      status: d.status,
      blockedOn: d.blockedOn,
      owner: nullable(d.owner),
      nextAction: nullable(d.nextAction),
      dueAt: d.dueAt === "" ? null : new Date(`${d.dueAt}T00:00:00.000Z`),
    },
    details:
      formData.get("detailsPresent") == null
        ? null
        : {
            signupUrl: nullable(d.signupUrl),
            programUrl: nullable(d.programUrl),
            contactEmail: nullable(d.contactEmail),
            contactName: nullable(d.contactName),
            commissionNote: nullable(d.commissionNote),
            cookieDays: d.cookieDays === "" ? null : Number(d.cookieDays),
            payoutNote: nullable(d.payoutNote),
            restrictions: nullable(d.restrictions),
            linkFormat: nullable(d.linkFormat),
            publisherId: nullable(d.publisherId),
            hasProductFeed: feed === "yes" ? true : feed === "no" ? false : null,
            feedUrl: nullable(d.feedUrl),
            feedNote: nullable(d.feedNote),
            adapterImplemented: values.adapterImplemented === "on",
            notes: nullable(d.notes),
          },
  };
}

/* ------------------------------------------------------------------ */
/* CRUD                                                               */
/* ------------------------------------------------------------------ */

export async function createProgram(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const result = await parseProgramForm(formData);
  if (!result.ok) return result.state;

  const now = new Date();
  try {
    await db.insert(schema.affiliatePrograms).values({
      id: `aff_${nanoid()}`,
      ...result.data,
      // Collapsed research panel → columns take their DB defaults.
      ...(result.details ?? {}),
      // A program created straight into a later status still gets its
      // milestone stamps — the queue reads them to age applications.
      appliedAt: APPLIED_STATUSES.includes(result.data.status) ? now : null,
      approvedAt: APPROVED_STATUSES.includes(result.data.status) ? now : null,
    });
  } catch (err) {
    await reportError(err, {
      scope: SCOPE,
      action: "createProgram",
      extra: { name: result.data.name },
    });
    return {
      ok: false,
      error: "Something went wrong saving the program. Please try again.",
      values: result.values,
    };
  }

  revalidatePath("/admin/affiliates");
  return { ok: true };
}

export async function updateProgram(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const programId = String(formData.get("programId") ?? "");
  const existing = await db.query.affiliatePrograms.findFirst({
    where: eq(schema.affiliatePrograms.id, programId),
  });
  if (!existing) return { ok: false, error: "Program not found." };

  const result = await parseProgramForm(formData);
  if (!result.ok) return result.state;

  // Milestone stamps are set on first arrival and never cleared — a program
  // that bounces back to "researching" was still applied to on that date.
  const now = new Date();
  const appliedAt =
    existing.appliedAt ??
    (APPLIED_STATUSES.includes(result.data.status) ? now : null);
  const approvedAt =
    existing.approvedAt ??
    (APPROVED_STATUSES.includes(result.data.status) ? now : null);

  try {
    await db
      .update(schema.affiliatePrograms)
      .set({
        ...result.data,
        // Absent when the research panel was collapsed — untouched, not blanked.
        ...(result.details ?? {}),
        appliedAt,
        approvedAt,
        updatedAt: now,
      })
      .where(eq(schema.affiliatePrograms.id, programId));
  } catch (err) {
    await reportError(err, {
      scope: SCOPE,
      action: "updateProgram",
      extra: { programId },
    });
    return {
      ok: false,
      error: "Something went wrong saving the program. Please try again.",
      values: result.values,
    };
  }

  revalidatePath("/admin/affiliates");
  return { ok: true };
}

export async function deleteProgram(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await isAdmin())) return notAuthorized();

  const programId = String(formData.get("programId") ?? "");
  if (!programId) return { ok: false, error: "Program not found." };

  try {
    await db
      .delete(schema.affiliatePrograms)
      .where(eq(schema.affiliatePrograms.id, programId));
  } catch (err) {
    await reportError(err, {
      scope: SCOPE,
      action: "deleteProgram",
      extra: { programId },
    });
    return { ok: false, error: "Something went wrong deleting the program." };
  }

  revalidatePath("/admin/affiliates");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Seed the queue from the catalog                                    */
/* ------------------------------------------------------------------ */

export type SeedResult = {
  ok: boolean;
  error?: string;
  created?: number;
  /** Brands already covered by an existing program's brandIds. */
  skipped?: number;
};

/**
 * Create a `not_started` / blocked-on-agent row for every catalog brand no
 * existing program already claims. Idempotent: coverage is derived from the
 * union of every program's brandIds, so a second run creates nothing.
 */
export async function seedProgramsFromBrands(): Promise<SeedResult> {
  if (!(await isAdmin())) return { ok: false, error: "Not authorized. Please sign in again." };

  try {
    const [brands, programs] = await Promise.all([
      db
        .select({ id: schema.brands.id, name: schema.brands.name })
        .from(schema.brands)
        .orderBy(asc(schema.brands.name)),
      db
        .select({ brandIds: schema.affiliatePrograms.brandIds })
        .from(schema.affiliatePrograms),
    ]);

    const covered = new Set(programs.flatMap((p) => p.brandIds));
    const missing = brands.filter((b) => !covered.has(b.id));
    if (missing.length === 0) {
      return { ok: true, created: 0, skipped: brands.length };
    }

    await db.insert(schema.affiliatePrograms).values(
      missing.map((b) => ({
        id: `aff_${nanoid()}`,
        name: b.name,
        kind: "direct",
        brandIds: [b.id],
        status: "not_started",
        blockedOn: "agent",
        nextAction: `Research: does ${b.name} run an affiliate program (direct or via a network)? Capture the signup URL, commission, cookie window, and whether there's a product feed.`,
      })),
    );

    revalidatePath("/admin/affiliates");
    return { ok: true, created: missing.length, skipped: brands.length - missing.length };
  } catch (err) {
    await reportError(err, { scope: SCOPE, action: "seedProgramsFromBrands" });
    return { ok: false, error: "Something went wrong seeding the queue." };
  }
}
