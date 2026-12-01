/**
 * Catalog queries — ARCHIVE EDITION. Same names and return shapes as the
 * original Drizzle/Neon versions, now answered from the frozen JSON
 * snapshot in lib/archive/snapshot.ts. Kept async so callers are unchanged.
 *
 * Write paths (createBuild, profiles, watchlist) were removed with the
 * features that used them.
 */
import type {
  Brand,
  Build,
  Category,
  Guide,
  Offer,
  Product,
} from "@/lib/db/schema";
import type { RulesProduct } from "./rules";
import * as snap from "@/lib/archive/snapshot";

export type ProductWithRefs = Product & { brand: Brand; category: Category };

function withRefs(p: Product): ProductWithRefs | undefined {
  const brand = snap.brandById.get(p.brandId);
  const category = snap.categoryById.get(p.categoryId);
  // Inner-join semantics: a product whose brand/category is missing drops out.
  return brand && category ? { ...p, brand, category } : undefined;
}

function joinAll(list: Product[]): ProductWithRefs[] {
  return list
    .map(withRefs)
    .filter((p): p is ProductWithRefs => p !== undefined);
}

export async function getCategories(): Promise<Category[]> {
  return [...snap.categories];
}

export async function getCategory(id: string): Promise<Category | undefined> {
  return snap.categoryById.get(id);
}

/** Active product counts per category (mega-menu tiles). */
export async function getCategoryCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const p of snap.products) {
    if (p.status !== "active") continue;
    counts[p.categoryId] = (counts[p.categoryId] ?? 0) + 1;
  }
  return counts;
}

export async function getBrands(): Promise<Brand[]> {
  return [...snap.brands];
}

export async function getActiveProducts(categoryId?: string): Promise<ProductWithRefs[]> {
  return joinAll(
    snap.products.filter(
      (p) => p.status === "active" && (!categoryId || p.categoryId === categoryId),
    ),
  ).sort(
    (a, b) =>
      a.brand.name.localeCompare(b.brand.name) || a.name.localeCompare(b.name),
  );
}

export type BestOffer = {
  vendor: string;
  priceCents: number;
  inStock: boolean;
  url: string;
};

export type ProductWithOffers = ProductWithRefs & {
  bestOffer: BestOffer | null;
  offerCount: number;
  ratingAvg: number | null;
  ratingCount: number;
};

/**
 * Attach the best offer (cheapest in-stock, else cheapest overall) and the
 * review aggregate. The offers table was empty at snapshot time, so in practice
 * bestOffer is null and prices fall back to MSRP — but the logic is intact.
 */
function attachOffersAndRatings(products: ProductWithRefs[]): ProductWithOffers[] {
  return products.map((p) => {
    const offers = snap.offers.filter((o) => o.productId === p.id);
    const pool = offers.some((o) => o.inStock)
      ? offers.filter((o) => o.inStock)
      : offers;
    const best = [...pool].sort((a, b) => a.priceCents - b.priceCents)[0];
    const ratings = snap.reviews.filter((r) => r.productId === p.id);
    return {
      ...p,
      offerCount: offers.length,
      bestOffer: best
        ? {
            vendor: best.vendor,
            priceCents: best.priceCents,
            inStock: best.inStock,
            url: best.url,
          }
        : null,
      ratingAvg:
        ratings.length > 0
          ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
          : null,
      ratingCount: ratings.length,
    };
  });
}

export async function getActiveProductsWithOffers(
  categoryId?: string,
): Promise<ProductWithOffers[]> {
  return attachOffersAndRatings(await getActiveProducts(categoryId));
}

/**
 * The catalog row shape shipped to client components (builder table, choose
 * tables, all-parts index). Relative to ProductWithOffers it drops the long
 * `description`, the timestamps, and — the big one — the full joined
 * category/brand objects: the category's `specFields` jsonb was being
 * re-serialized into the RSC payload once PER PRODUCT ROW. Add fields here
 * only when a client component actually renders them.
 */
export type CatalogProduct = Omit<
  ProductWithOffers,
  | "description"
  | "createdAt"
  | "updatedAt"
  | "brand"
  | "category"
  // Ops-only bookkeeping (which specs the manufacturer doesn't publish) —
  // the public tables never render it, so it stays off the wire.
  | "specsUnavailable"
> & {
  brand: { id: string; name: string };
  category: { id: string; name: string };
};

export function toCatalogProduct(p: ProductWithOffers): CatalogProduct {
  return {
    id: p.id,
    numId: p.numId,
    slug: p.slug,
    categoryId: p.categoryId,
    brandId: p.brandId,
    name: p.name,
    status: p.status,
    msrpCents: p.msrpCents,
    imageUrl: p.imageUrl,
    platforms: p.platforms,
    specs: p.specs,
    bestOffer: p.bestOffer,
    offerCount: p.offerCount,
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    brand: { id: p.brand.id, name: p.brand.name },
    category: { id: p.category.id, name: p.category.name },
  };
}

/**
 * The slimmest useful row: what the compat filter needs to run the rules
 * engine client-side (see RulesProduct). Used for the whole-catalog prop on
 * category pages, where full rows would serialize ~10× the bytes.
 */
export function toRulesProduct(p: ProductWithRefs): RulesProduct {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    specs: p.specs,
  };
}

/** The ≤4 "More {category}" cards on a product page: same brand first, then A–Z. */
export async function getRelatedProducts(
  categoryId: string,
  excludeProductId: string,
  brandId: string,
  limit = 4,
): Promise<ProductWithOffers[]> {
  const rows = joinAll(
    snap.products.filter(
      (p) =>
        p.categoryId === categoryId &&
        p.status === "active" &&
        p.id !== excludeProductId,
    ),
  )
    .sort(
      (a, b) =>
        Number(b.brandId === brandId) - Number(a.brandId === brandId) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
  return attachOffersAndRatings(rows);
}

/** Products by slug, in the requested order (compare pages). */
export async function getProductsBySlugsWithOffers(
  slugs: string[],
): Promise<ProductWithOffers[]> {
  const ordered = slugs
    .map((s) => snap.productBySlug.get(s))
    .filter((p): p is Product => Boolean(p) && p?.status === "active");
  return attachOffersAndRatings(joinAll(ordered));
}

export type ReviewWithUser = {
  id: string;
  userId: string;
  userName: string | null;
  userUsername: string | null;
  rating: number;
  body: string;
  createdAt: Date;
  updatedAt: Date;
};

export async function getProductReviews(
  productId: string,
): Promise<ReviewWithUser[]> {
  return snap.reviews
    .filter((r) => r.productId === productId)
    .map((r) => ({
      id: r.id,
      userId: r.userId ?? "user_unknown",
      userName: r.userName,
      userUsername: r.userUsername,
      rating: r.rating,
      body: r.body,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
}

export async function getProductBySlug(slug: string): Promise<ProductWithRefs | undefined> {
  const p = snap.productBySlug.get(slug);
  return p ? withRefs(p) : undefined;
}

export async function getProductsByIds(ids: string[]): Promise<ProductWithRefs[]> {
  return joinAll(
    [...new Set(ids)]
      .map((id) => snap.productById.get(id))
      .filter((p): p is Product => Boolean(p)),
  );
}

/**
 * Products by compact `numId` (deterministic /list/[code] URLs). Ids that no
 * longer exist simply don't come back — callers degrade gracefully. Active
 * only (the snapshot holds nothing else).
 */
export async function getProductsByNumIds(
  numIds: number[],
): Promise<ProductWithRefs[]> {
  return joinAll(
    [...new Set(numIds)]
      .map((n) => snap.productByNumId.get(n))
      .filter((p): p is Product => Boolean(p) && p?.status === "active"),
  );
}

export async function getOffers(productId: string): Promise<Offer[]> {
  return snap.offers
    .filter((o) => o.productId === productId)
    .sort((a, b) => a.priceCents - b.priceCents);
}

/** Best displayable price for a product: cheapest in-stock offer, else MSRP. */
export function displayPriceCents(product: Product, offers: Offer[]): number | null {
  const inStock = offers.filter((o) => o.inStock);
  if (inStock.length > 0) return Math.min(...inStock.map((o) => o.priceCents));
  return product.msrpCents ?? null;
}

/** Strip the archive-only fields so callers get a plain Build row. */
function plainBuild(b: snap.ArchivedBuild): Build {
  return {
    id: b.id,
    slug: b.slug,
    name: b.name,
    items: b.items,
    source: b.source,
    userId: b.userId,
    description: b.description,
    publishedAt: b.publishedAt,
    createdAt: b.createdAt,
  };
}

export async function getBuildBySlug(slug: string): Promise<
  | {
      build: Build;
      products: ProductWithRefs[];
      userName: string | null;
      userUsername: string | null;
      photos: { id: string; url: string }[];
    }
  | undefined
> {
  const b = snap.buildBySlug.get(slug);
  if (!b) return undefined;
  return {
    build: plainBuild(b),
    products: await getProductsByIds(b.items.map((i) => i.productId)),
    userName: b.userName,
    userUsername: b.userUsername,
    photos: snap.buildPhotos
      .filter((p) => p.buildId === b.id)
      .map((p) => ({ id: p.id, url: p.url })),
  };
}

export type PublishedBuild = Build & {
  userName: string | null;
  userUsername: string | null;
  commentCount: number;
  voteCount: number;
  coverUrl: string | null;
};

export async function getPublishedBuilds(): Promise<PublishedBuild[]> {
  return snap.builds
    .filter((b) => b.publishedAt !== null)
    .sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0))
    .map((b) => ({
      ...plainBuild(b),
      userName: b.userName,
      userUsername: b.userUsername,
      // Comments were not archived (the feature is gone); none existed.
      commentCount: 0,
      voteCount: b.voteCount,
      coverUrl: snap.buildPhotos.find((p) => p.buildId === b.id)?.url ?? null,
    }));
}

/** Slug + publish date for every published build. */
export async function getPublishedBuildSlugs(): Promise<
  { slug: string; publishedAt: Date }[]
> {
  return (await getPublishedBuilds()).map((b) => ({
    slug: b.slug,
    publishedAt: b.publishedAt as Date,
  }));
}

export type CommentWithUser = {
  id: string;
  userId: string;
  userName: string | null;
  userUsername: string | null;
  parentId: string | null;
  body: string;
  createdAt: Date;
};

/** Comments were not archived (none existed at snapshot time). */
export async function getBuildComments(
  buildId: string,
): Promise<CommentWithUser[]> {
  void buildId;
  return [];
}

export type GuideWithBuild = Guide & { build: Build };

function guideWithBuild(g: Guide): GuideWithBuild | undefined {
  const b = snap.buildById.get(g.buildId);
  return b ? { ...g, build: plainBuild(b) } : undefined;
}

export async function getPublishedGuides(): Promise<GuideWithBuild[]> {
  return snap.guides
    .filter((g) => g.published)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.createdAt.getTime() - b.createdAt.getTime(),
    )
    .map(guideWithBuild)
    .filter((g): g is GuideWithBuild => g !== undefined);
}

export async function getGuideBySlug(
  slug: string,
): Promise<GuideWithBuild | undefined> {
  const g = snap.guides.find((x) => x.slug === slug);
  return g ? guideWithBuild(g) : undefined;
}

export { formatPrice } from "./format";
