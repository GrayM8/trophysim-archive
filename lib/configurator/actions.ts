"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, count, eq, isNull, sql } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import {
  createBuild,
  getProductsByIds,
  type ProductWithRefs,
} from "@/lib/configurator/queries";
import { createPriceAlert } from "@/lib/configurator/price-history";

const shortId = customAlphabet(
  "abcdefghijklmnopqrstuvwxyz0123456789",
  16,
);

/** Owner (or admin): permanently delete a saved build. */
export async function deleteBuild(slug: string): Promise<PublishResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, slug),
  });
  if (!build) return { ok: false, error: "Build not found." };
  const isOwner = build.userId === session.user.id;
  const isAdmin = session.user.role === "admin";
  if (!isOwner && !isAdmin) return { ok: false, error: "Not allowed." };

  // Guides reference builds with a cascade — protect curated content.
  const guide = await db.query.guides.findFirst({
    where: eq(schema.guides.buildId, build.id),
  });
  if (guide) {
    return {
      ok: false,
      error: "This build backs a published guide — delete the guide first.",
    };
  }

  await db.delete(schema.builds).where(eq(schema.builds.id, build.id));
  revalidatePath("/builds");
  revalidatePath("/account");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Build photos                                                       */
/* ------------------------------------------------------------------ */

const MAX_PHOTOS_PER_BUILD = 6;

export type PhotoResult = { ok: true } | { ok: false; error: string };

/**
 * Register an uploaded photo. The blob was already gated by the upload-token
 * route; this re-verifies ownership and that the URL points into our store
 * at this build's prefix before trusting it.
 */
export async function addBuildPhoto(input: {
  slug: string;
  url: string;
}): Promise<PhotoResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, input.slug),
  });
  if (!build || build.userId !== session.user.id) {
    return { ok: false, error: "Only the build's owner can add photos." };
  }

  let parsed: URL;
  try {
    parsed = new URL(input.url);
  } catch {
    return { ok: false, error: "Bad photo URL." };
  }
  if (
    parsed.protocol !== "https:" ||
    !parsed.hostname.endsWith(".public.blob.vercel-storage.com") ||
    !parsed.pathname.startsWith(`/builds/${build.id}/`)
  ) {
    return { ok: false, error: "Bad photo URL." };
  }

  const existing = await db.query.buildPhotos.findMany({
    where: eq(schema.buildPhotos.buildId, build.id),
    columns: { id: true, url: true },
  });
  if (existing.some((p) => p.url === input.url)) return { ok: true };
  if (existing.length >= MAX_PHOTOS_PER_BUILD) {
    return { ok: false, error: `Limit is ${MAX_PHOTOS_PER_BUILD} photos per build.` };
  }

  await db.insert(schema.buildPhotos).values({
    id: `photo_${shortId()}`,
    buildId: build.id,
    url: input.url,
  });

  revalidatePath(`/builds/${build.slug}`);
  revalidatePath("/builds");
  return { ok: true };
}

/** Delete a photo — the build's owner or an admin. Removes the blob too. */
export async function removeBuildPhoto(photoId: string): Promise<PhotoResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const rows = await db
    .select({ photo: schema.buildPhotos, build: schema.builds })
    .from(schema.buildPhotos)
    .innerJoin(schema.builds, eq(schema.buildPhotos.buildId, schema.builds.id))
    .where(eq(schema.buildPhotos.id, photoId));
  const row = rows[0];
  if (!row) return { ok: false, error: "Photo not found." };

  const allowed =
    row.build.userId === session.user.id || session.user.role === "admin";
  if (!allowed) return { ok: false, error: "Not allowed." };

  await db
    .delete(schema.buildPhotos)
    .where(eq(schema.buildPhotos.id, photoId));
  try {
    const { del } = await import("@vercel/blob");
    await del(row.photo.url);
  } catch (err) {
    // Orphaned blob — non-fatal; log for a future cleanup pass.
    console.error("[build-photos] blob delete failed:", err);
  }

  revalidatePath(`/builds/${row.build.slug}`);
  revalidatePath("/builds");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Build votes                                                        */
/* ------------------------------------------------------------------ */

const BUILD_SLUG = /^[a-z0-9]{4,20}$/;

export type VoteState = { count: number; voted: boolean };

/** Current vote count + whether the signed-in user has voted. */
export async function getBuildVoteState(slug: string): Promise<VoteState> {
  if (!BUILD_SLUG.test(slug)) return { count: 0, voted: false };
  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, slug),
  });
  if (!build) return { count: 0, voted: false };
  const session = await auth.api.getSession({ headers: await headers() });
  const [countRow, mine] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.buildVotes)
      .where(eq(schema.buildVotes.buildId, build.id)),
    session
      ? db.query.buildVotes.findFirst({
          where: and(
            eq(schema.buildVotes.buildId, build.id),
            eq(schema.buildVotes.userId, session.user.id),
          ),
        })
      : Promise.resolve(undefined),
  ]);
  return { count: countRow[0]?.count ?? 0, voted: Boolean(mine) };
}

export type ToggleVoteResult =
  | ({ ok: true } & VoteState)
  | { ok: false; error: string };

/** Toggle the signed-in user's vote on a published build (no self-votes). */
export async function toggleBuildVote(slug: string): Promise<ToggleVoteResult> {
  if (!BUILD_SLUG.test(slug)) return { ok: false, error: "Bad build." };
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in to vote." };

  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, slug),
  });
  if (!build || !build.publishedAt) {
    return { ok: false, error: "Voting is only open on published builds." };
  }
  if (build.userId === session.user.id) {
    return { ok: false, error: "You can't vote for your own build." };
  }

  const existing = await db.query.buildVotes.findFirst({
    where: and(
      eq(schema.buildVotes.buildId, build.id),
      eq(schema.buildVotes.userId, session.user.id),
    ),
  });
  if (existing) {
    await db
      .delete(schema.buildVotes)
      .where(
        and(
          eq(schema.buildVotes.buildId, build.id),
          eq(schema.buildVotes.userId, session.user.id),
        ),
      );
  } else {
    await db.insert(schema.buildVotes).values({
      buildId: build.id,
      userId: session.user.id,
    });
  }

  const countRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.buildVotes)
    .where(eq(schema.buildVotes.buildId, build.id));

  revalidatePath("/builds");
  return { ok: true, count: countRow[0]?.count ?? 0, voted: !existing };
}

/* ------------------------------------------------------------------ */
/* Content reports                                                    */
/* ------------------------------------------------------------------ */

const reportSchema = z.object({
  targetType: z.enum(["build", "comment", "review"]),
  targetId: z.string().max(64),
  reason: z.string().trim().max(500, "Keep it under 500 characters.").optional(),
});

export type ReportResult = { ok: true } | { ok: false; error: string };

/** Flag content for the founders — records the report and emails them. */
export async function reportContent(input: {
  targetType: "build" | "comment" | "review";
  targetId: string;
  reason?: string;
}): Promise<ReportResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the report and try again." };
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in to report content." };

  const { targetType, targetId, reason } = parsed.data;
  let targetPath: string | null = null;
  if (targetType === "build") {
    const build = await db.query.builds.findFirst({
      where: eq(schema.builds.id, targetId),
    });
    if (build) targetPath = `/builds/${build.slug}`;
  } else if (targetType === "comment") {
    const rows = await db
      .select({ slug: schema.builds.slug })
      .from(schema.comments)
      .innerJoin(schema.builds, eq(schema.comments.buildId, schema.builds.id))
      .where(eq(schema.comments.id, targetId));
    if (rows[0]) targetPath = `/builds/${rows[0].slug}`;
  } else {
    const rows = await db
      .select({ categoryId: schema.products.categoryId, slug: schema.products.slug })
      .from(schema.reviews)
      .innerJoin(schema.products, eq(schema.reviews.productId, schema.products.id))
      .where(eq(schema.reviews.id, targetId));
    if (rows[0]) targetPath = `/parts/${rows[0].categoryId}/${rows[0].slug}`;
  }
  if (!targetPath) return { ok: false, error: "That content no longer exists." };

  try {
    await db.insert(schema.reports).values({
      id: `rpt_${shortId()}`,
      targetType,
      targetId,
      reason: reason || null,
      reporterId: session.user.id,
    });
  } catch {
    // Unique violation — this user already reported it. Treat as success.
    return { ok: true };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    try {
      const { Resend } = await import("resend");
      const { site } = await import("@/lib/site");
      const { siteUrl } = await import("@/lib/seo");
      const resend = new Resend(apiKey);
      const { renderEmail } = await import("@/lib/email");
      const { html, text } = renderEmail({
        heading: `Content reported: ${targetType}`,
        rows: [
          ["Where", `${siteUrl}${targetPath}`],
          ["Target id", targetId],
          ["Reported by", session.user.email],
          ["Reason", reason || "(none given)"],
        ],
        cta: { label: "Open reported content", url: `${siteUrl}${targetPath}` },
        footerNote: "Moderate it from the admin Reports tab (/admin/reports).",
      });
      await resend.emails.send({
        from: `${site.name} <noreply@${site.domains.sending}>`,
        to: site.email.notifyTo,
        cc: site.email.notifyCc as unknown as string[],
        subject: `[report] ${targetType} flagged on ${site.name}`,
        html,
        text,
      });
    } catch (err) {
      console.error("[reports] email failed:", err);
    }
  } else {
    console.info(`[reports] (resend disabled) ${targetType} ${targetId} reported`);
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Build comments                                                     */
/* ------------------------------------------------------------------ */

const commentSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]{4,20}$/),
  body: z
    .string()
    .trim()
    .min(2, "Say a little more.")
    .max(1000, "Keep it under 1,000 characters."),
  parentId: z.string().max(64).optional(),
});

export type CommentResult = { ok: true } | { ok: false; error: string };

/** Post a comment (or a single-level reply) on a published build. */
export async function addComment(input: {
  slug: string;
  body: string;
  parentId?: string;
}): Promise<CommentResult> {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the comment and try again.",
    };
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in to comment." };

  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, parsed.data.slug),
  });
  if (!build || !build.publishedAt) {
    return { ok: false, error: "Comments are only open on published builds." };
  }

  if (parsed.data.parentId) {
    const parent = await db.query.comments.findFirst({
      where: eq(schema.comments.id, parsed.data.parentId),
    });
    if (!parent || parent.buildId !== build.id) {
      return { ok: false, error: "That comment no longer exists." };
    }
    // Single-level threading: no replies to replies.
    if (parent.parentId !== null) {
      return { ok: false, error: "Replies can't be replied to." };
    }
  }

  await db.insert(schema.comments).values({
    id: `cmt_${shortId()}`,
    buildId: build.id,
    userId: session.user.id,
    parentId: parsed.data.parentId ?? null,
    body: parsed.data.body,
  });

  revalidatePath(`/builds/${build.slug}`);
  revalidatePath("/builds");
  return { ok: true };
}

/** Delete a comment — its author, the build's owner, or an admin. */
export async function deleteComment(commentId: string): Promise<CommentResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const rows = await db
    .select({ comment: schema.comments, build: schema.builds })
    .from(schema.comments)
    .innerJoin(schema.builds, eq(schema.comments.buildId, schema.builds.id))
    .where(eq(schema.comments.id, commentId));
  const row = rows[0];
  if (!row) return { ok: false, error: "Comment not found." };

  const allowed =
    row.comment.userId === session.user.id ||
    row.build.userId === session.user.id ||
    session.user.role === "admin";
  if (!allowed) return { ok: false, error: "Not allowed." };

  await db.delete(schema.comments).where(eq(schema.comments.id, commentId));
  revalidatePath(`/builds/${row.build.slug}`);
  revalidatePath("/builds");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Part reviews                                                       */
/* ------------------------------------------------------------------ */

const reviewSchema = z.object({
  productId: z.string().max(64),
  rating: z.coerce.number().int().min(1, "Pick a star rating.").max(5),
  body: z
    .string()
    .trim()
    .min(10, "Tell people a bit more — at least 10 characters.")
    .max(2000, "Keep it under 2,000 characters."),
});

export type ReviewResult = { ok: true } | { ok: false; error: string };

/** Create or update the signed-in user's review of a product. */
export async function upsertReview(input: {
  productId: string;
  rating: number;
  body: string;
}): Promise<ReviewResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the form and try again.",
    };
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in to review parts." };

  const product = await db.query.products.findFirst({
    where: eq(schema.products.id, parsed.data.productId),
  });
  if (!product || product.status !== "active") {
    return { ok: false, error: "Product not found." };
  }

  const existing = await db.query.reviews.findFirst({
    where: and(
      eq(schema.reviews.productId, product.id),
      eq(schema.reviews.userId, session.user.id),
    ),
  });
  if (existing) {
    await db
      .update(schema.reviews)
      .set({
        rating: parsed.data.rating,
        body: parsed.data.body,
        updatedAt: new Date(),
      })
      .where(eq(schema.reviews.id, existing.id));
  } else {
    await db.insert(schema.reviews).values({
      id: `rev_${shortId()}`,
      productId: product.id,
      userId: session.user.id,
      rating: parsed.data.rating,
      body: parsed.data.body,
    });
  }

  revalidatePath(`/parts/${product.categoryId}/${product.slug}`);
  revalidatePath(`/parts/${product.categoryId}`);
  return { ok: true };
}

/** Delete a review — its author, or an admin (moderation). */
export async function deleteReview(reviewId: string): Promise<ReviewResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const rows = await db
    .select({ review: schema.reviews, product: schema.products })
    .from(schema.reviews)
    .innerJoin(schema.products, eq(schema.reviews.productId, schema.products.id))
    .where(eq(schema.reviews.id, reviewId));
  const row = rows[0];
  if (!row) return { ok: false, error: "Review not found." };

  const isOwner = row.review.userId === session.user.id;
  const isAdmin = session.user.role === "admin";
  if (!isOwner && !isAdmin) return { ok: false, error: "Not allowed." };

  await db.delete(schema.reviews).where(eq(schema.reviews.id, reviewId));
  revalidatePath(`/parts/${row.product.categoryId}/${row.product.slug}`);
  revalidatePath(`/parts/${row.product.categoryId}`);
  return { ok: true };
}

const priceAlertSchema = z.object({
  productId: z.string().max(64),
  thresholdDollars: z.coerce
    .number()
    .min(1, "Enter a target price.")
    .max(100000, "That's above any price we track."),
  /** Honeypot — real users never fill this. */
  website: z.literal(""),
});

/** Nobody can hold more than this many active watches (abuse ceiling). */
const MAX_ACTIVE_ALERTS_PER_USER = 100;

export type PriceAlertState = {
  status: "idle" | "success" | "error";
  message?: string;
  thresholdCents?: number;
};

/** Remove one of the signed-in user's price watches (watchlist page). */
export async function removePriceAlert(
  alertId: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in to manage your watchlist." };
  const res = await db
    .delete(schema.priceAlerts)
    .where(
      and(
        eq(schema.priceAlerts.id, alertId),
        eq(schema.priceAlerts.email, session.user.email),
      ),
    );
  if (res.rowCount !== 1) return { ok: false, error: "Watch not found." };
  return { ok: true };
}

export async function createPriceAlertAction(
  _prev: PriceAlertState,
  formData: FormData,
): Promise<PriceAlertState> {
  // Watches are ACCOUNT-ONLY and always use the session's verified address.
  // An anonymous form that accepted a typed email would let anyone subscribe
  // any address from our sending domain — a mass-mail amplifier.
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return {
      status: "error",
      message: "Sign in to watch this price.",
    };
  }
  const email = session.user.email;

  const parsed = priceAlertSchema.safeParse({
    productId: formData.get("productId"),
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

  const [{ value: activeCount }] = await db
    .select({ value: count() })
    .from(schema.priceAlerts)
    .where(
      and(
        eq(schema.priceAlerts.email, email),
        isNull(schema.priceAlerts.triggeredAt),
      ),
    );
  if (activeCount >= MAX_ACTIVE_ALERTS_PER_USER) {
    return {
      status: "error",
      message: `You're watching ${MAX_ACTIVE_ALERTS_PER_USER} parts already — remove one from your watchlist first.`,
    };
  }

  const thresholdCents = Math.round(parsed.data.thresholdDollars * 100);
  await createPriceAlert({
    productId: product.id,
    email,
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
