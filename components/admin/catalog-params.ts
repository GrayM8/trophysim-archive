import type { AdminProductSort } from "@/app/admin/queries";

/**
 * Shared between the server page (param parsing) and the client table
 * (URL building) — lives in its own module so the server side never
 * imports through a "use client" boundary.
 */

export const PER_PAGE_OPTIONS = [25, 50, 100];

export type CatalogParams = {
  q: string;
  category: string;
  /** Product status filter — dashboard deep-links `?status=draft`. */
  status: string;
  /** Missing-image filter — dashboard deep-links `?missingImage=1`. */
  missingImage: boolean;
  sort: AdminProductSort;
  dir: "asc" | "desc";
  page: number;
  per: number;
};
