import { getActiveProductsWithOffers, getCategories } from "./queries";

/**
 * ARCHIVE EDITION. These used to wrap the Neon catalog fetch in
 * unstable_cache so /builder (request-dynamic) didn't wake the database on
 * every visit. The catalog is now an in-memory JSON snapshot, so there is
 * nothing to cache — the names stay so /builder is unchanged.
 */
export const CATALOG_TAG = "catalog";

export const getCachedCatalog = () => getActiveProductsWithOffers();

export const getCachedCategories = () => getCategories();
