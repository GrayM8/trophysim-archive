/**
 * The archived catalog: a frozen JSON snapshot of the production database,
 * taken when TrophySim closed (Nov 30, 2026). It replaces Neon/Drizzle for
 * every public page — nothing in the archive talks to a database.
 *
 * Data lives in data/archive/*.json, written once by
 * scripts/archive/export-snapshot.mjs (+ mirror-images.mjs for image paths).
 * This module revives Date fields and builds lookup indexes; the query
 * functions in lib/configurator/queries.ts and price-history.ts read from it
 * with their original names and return shapes.
 *
 * Server-side only: never import this from a "use client" component (the
 * catalog + price history would be shipped to the browser).
 */
import catalogJson from "@/data/archive/catalog.json";
import buildsJson from "@/data/archive/builds.json";
import reviewsJson from "@/data/archive/reviews.json";
import priceJson from "@/data/archive/price-history.json";
import metaJson from "@/data/archive/meta.json";
import type {
  Brand,
  Build,
  BuildPhoto,
  Category,
  Guide,
  Offer,
  Product,
} from "@/lib/db/schema";

/** When the snapshot's newest price point was captured. Charts end here. */
export const SNAPSHOT_AT = new Date(metaJson.snapshotAt);

type Raw<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };
const toDate = (s: string) => new Date(s);
const toDateOrNull = (s: string | null) => (s ? new Date(s) : null);

/* ------------------------------------------------------------------ */
/* Catalog                                                            */
/* ------------------------------------------------------------------ */

const rawCatalog = catalogJson as unknown as {
  categories: Category[];
  brands: Brand[];
  products: Raw<Product>[];
  offers: Raw<Offer>[];
};

export const categories: Category[] = [...rawCatalog.categories].sort(
  (a, b) => a.sortOrder - b.sortOrder,
);
export const brands: Brand[] = [...rawCatalog.brands].sort((a, b) =>
  a.name.localeCompare(b.name),
);
export const products: Product[] = rawCatalog.products.map((p) => ({
  ...p,
  createdAt: toDate(p.createdAt),
  updatedAt: toDate(p.updatedAt),
}));
export const offers: Offer[] = rawCatalog.offers.map((o) => ({
  ...o,
  lastCheckedAt: toDate(o.lastCheckedAt),
}));

export const categoryById = new Map(categories.map((c) => [c.id, c]));
export const brandById = new Map(brands.map((b) => [b.id, b]));
export const productById = new Map(products.map((p) => [p.id, p]));
export const productBySlug = new Map(products.map((p) => [p.slug, p]));
export const productByNumId = new Map(products.map((p) => [p.numId, p]));

/* ------------------------------------------------------------------ */
/* Builds, guides, photos                                             */
/* ------------------------------------------------------------------ */

/** A build plus its owner's public display fields (no ids, no emails). */
export type ArchivedBuild = Build & {
  userName: string | null;
  userUsername: string | null;
  voteCount: number;
};

const rawBuilds = buildsJson as unknown as {
  builds: (Raw<Build> & {
    userName: string | null;
    userUsername: string | null;
    voteCount: number;
  })[];
  guides: Raw<Guide>[];
  buildPhotos: Raw<BuildPhoto>[];
};

export const builds: ArchivedBuild[] = rawBuilds.builds.map((b) => ({
  ...b,
  publishedAt: toDateOrNull(b.publishedAt),
  createdAt: toDate(b.createdAt),
}));
export const buildBySlug = new Map(builds.map((b) => [b.slug, b]));
export const buildById = new Map(builds.map((b) => [b.id, b]));

export const guides: Guide[] = rawBuilds.guides.map((g) => ({
  ...g,
  createdAt: toDate(g.createdAt),
  updatedAt: toDate(g.updatedAt),
}));

export const buildPhotos: BuildPhoto[] = rawBuilds.buildPhotos.map((p) => ({
  ...p,
  createdAt: toDate(p.createdAt),
}));

/* ------------------------------------------------------------------ */
/* Reviews                                                            */
/* ------------------------------------------------------------------ */

export type ArchivedReview = {
  id: string;
  productId: string;
  /** Opaque per-snapshot id (user_1, …) — never a real account id. */
  userId: string | null;
  userName: string | null;
  userUsername: string | null;
  rating: number;
  body: string;
  createdAt: Date;
  updatedAt: Date;
};

const rawReviews = reviewsJson as unknown as {
  reviews: Raw<ArchivedReview>[];
};

/** Newest first. */
export const reviews: ArchivedReview[] = rawReviews.reviews
  .map((r) => ({
    ...r,
    createdAt: toDate(r.createdAt),
    updatedAt: toDate(r.updatedAt),
  }))
  .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

/* ------------------------------------------------------------------ */
/* Price history (best in-stock price per UTC day)                    */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;
const rawPrices = priceJson as unknown as {
  epoch: string;
  lastDay: string;
  /** productId -> [startDayOffset, runLength, priceCents][] */
  series: Record<string, [number, number, number][]>;
};
const epochMs = Date.parse(`${rawPrices.epoch}T00:00:00Z`);

/**
 * One product's daily best prices, ascending by day, restricted to days on
 * or after `sinceDay` (YYYY-MM-DD). Gap days (no capture) are absent, as
 * they were in the database.
 */
export function dailySeries(
  productId: string,
  sinceDay?: string,
): { day: string; priceCents: number }[] {
  const runs = rawPrices.series[productId];
  if (!runs) return [];
  const out: { day: string; priceCents: number }[] = [];
  for (const [start, length, cents] of runs) {
    for (let i = 0; i < length; i++) {
      const day = new Date(epochMs + (start + i) * DAY_MS)
        .toISOString()
        .slice(0, 10);
      if (sinceDay && day < sinceDay) continue;
      out.push({ day, priceCents: cents });
    }
  }
  return out;
}

/** The UTC day `days` before the snapshot — the start of an N-day window. */
export function windowStartDay(days: number): string {
  return new Date(SNAPSHOT_AT.getTime() - days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}
