import { unstable_cache } from "next/cache";
import { getActiveProductsWithOffers, getCategories } from "./queries";

/**
 * Data-cache tag for the full catalog. Admin catalog writes call
 * revalidateTag(CATALOG_TAG) so /builder picks up edits immediately;
 * the 5-minute revalidate below is the ceiling otherwise, matching the
 * ISR window already accepted on /parts pages.
 */
export const CATALOG_TAG = "catalog";

/**
 * /builder is request-dynamic (it reads searchParams), so without this
 * every visit woke the database to pull the full catalog. These serve the
 * render from Next's Data Cache instead — a cache hit never opens a DB
 * connection, which is what lets Neon scale to zero between edits.
 *
 * NB: unstable_cache JSON-serializes, so Date columns (createdAt etc.)
 * revive as strings. Nothing downstream of /builder reads them — keep it
 * that way, or convert here before returning.
 */
export const getCachedCatalog = unstable_cache(
  () => getActiveProductsWithOffers(),
  ["builder-catalog"],
  { revalidate: 300, tags: [CATALOG_TAG] },
);

export const getCachedCategories = unstable_cache(
  () => getCategories(),
  ["builder-categories"],
  { revalidate: 300, tags: [CATALOG_TAG] },
);
