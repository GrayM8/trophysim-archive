import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/** A build owner's own review of a part that appears in their build. */
export type BuilderReview = {
  productId: string;
  rating: number;
  body: string;
};

/**
 * Reviews the build OWNER left on parts in the build — surfaced inline under
 * the matching part rows on /builds/[slug] as "Builder's review". Keyed by
 * productId. Anonymous builds (userId null) surface nothing.
 *
 * Lives here (not lib/configurator/queries.ts) so the build page owns its
 * own lookup.
 */
export async function getBuilderReviews(
  userId: string | null,
  productIds: string[],
): Promise<Map<string, BuilderReview>> {
  if (!userId || productIds.length === 0) return new Map();
  const rows = await db
    .select({
      productId: schema.reviews.productId,
      rating: schema.reviews.rating,
      body: schema.reviews.body,
    })
    .from(schema.reviews)
    .where(
      and(
        eq(schema.reviews.userId, userId),
        inArray(schema.reviews.productId, productIds),
      ),
    );
  return new Map(rows.map((r) => [r.productId, r]));
}
