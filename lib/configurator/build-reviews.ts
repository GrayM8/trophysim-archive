import { reviews } from "@/lib/archive/snapshot";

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
 * ARCHIVE EDITION: read from the JSON snapshot, where build owners and
 * review authors share the same opaque per-snapshot user id.
 */
export async function getBuilderReviews(
  userId: string | null,
  productIds: string[],
): Promise<Map<string, BuilderReview>> {
  if (!userId || productIds.length === 0) return new Map();
  const wanted = new Set(productIds);
  return new Map(
    reviews
      .filter((r) => r.userId === userId && wanted.has(r.productId))
      .map((r) => [
        r.productId,
        { productId: r.productId, rating: r.rating, body: r.body },
      ]),
  );
}
