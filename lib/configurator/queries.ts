import { and, asc, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { db, schema } from "@/lib/db";
import type {
  Brand,
  Build,
  Category,
  Guide,
  Offer,
  Product,
} from "@/lib/db/schema";
import type { BuildItem } from "./types";
import type { RulesProduct } from "./rules";

export type ProductWithRefs = Product & { brand: Brand; category: Category };

const buildSlug = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 10);

export async function getCategories(): Promise<Category[]> {
  return db.query.categories.findMany({
    orderBy: asc(schema.categories.sortOrder),
  });
}

export async function getCategory(id: string): Promise<Category | undefined> {
  return db.query.categories.findFirst({
    where: eq(schema.categories.id, id),
  });
}

/** Active product counts per category (mega-menu tiles). */
export async function getCategoryCounts(): Promise<Record<string, number>> {
  const rows = await db
    .select({
      categoryId: schema.products.categoryId,
      count: sql<number>`count(*)::int`,
    })
    .from(schema.products)
    .where(eq(schema.products.status, "active"))
    .groupBy(schema.products.categoryId);
  return Object.fromEntries(rows.map((r) => [r.categoryId, r.count]));
}

export async function getBrands(): Promise<Brand[]> {
  return db.query.brands.findMany({ orderBy: asc(schema.brands.name) });
}

function joinRefs(rows: { products: Product; brands: Brand; categories: Category }[]): ProductWithRefs[] {
  return rows.map((r) => ({ ...r.products, brand: r.brands, category: r.categories }));
}

export async function getActiveProducts(categoryId?: string): Promise<ProductWithRefs[]> {
  const base = db
    .select()
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(
      categoryId
        ? eq(schema.products.categoryId, categoryId)
        : undefined,
    )
    .orderBy(asc(schema.brands.name), asc(schema.products.name));
  const rows = await base;
  return joinRefs(rows).filter((p) => p.status === "active");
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
 * Active products with their best offer attached (cheapest in-stock offer,
 * else cheapest overall). Powers the builder table and choose screens.
 */
async function attachOffersAndRatings(
  products: ProductWithRefs[],
): Promise<ProductWithOffers[]> {
  if (products.length === 0) return [];
  const ids = products.map((p) => p.id);
  const [offerRows, ratingRows] = await Promise.all([
    db.select().from(schema.offers).where(inArray(schema.offers.productId, ids)),
    db
      .select({
        productId: schema.reviews.productId,
        avg: sql<number>`avg(${schema.reviews.rating})::float`,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.reviews)
      .where(inArray(schema.reviews.productId, ids))
      .groupBy(schema.reviews.productId),
  ]);
  const byProduct = new Map<string, Offer[]>();
  for (const offer of offerRows) {
    const list = byProduct.get(offer.productId) ?? [];
    list.push(offer);
    byProduct.set(offer.productId, list);
  }
  const ratingByProduct = new Map(ratingRows.map((r) => [r.productId, r]));
  return products.map((p) => {
    const offers = byProduct.get(p.id) ?? [];
    const pool = offers.some((o) => o.inStock)
      ? offers.filter((o) => o.inStock)
      : offers;
    const best = pool.sort((a, b) => a.priceCents - b.priceCents)[0];
    const rating = ratingByProduct.get(p.id);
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
      ratingAvg: rating?.avg ?? null,
      ratingCount: rating?.count ?? 0,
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

/**
 * The ≤4 "More {category}" cards on a product page: same-brand products
 * first, then A–Z. A targeted LIMIT query — the old approach fetched the
 * entire category (100 rows in the biggest) to render four cards, which
 * made every ISR re-render of every product page O(category²) against the
 * database.
 */
export async function getRelatedProducts(
  categoryId: string,
  excludeProductId: string,
  brandId: string,
  limit = 4,
): Promise<ProductWithOffers[]> {
  const rows = await db
    .select()
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(
      and(
        eq(schema.products.categoryId, categoryId),
        eq(schema.products.status, "active"),
        ne(schema.products.id, excludeProductId),
      ),
    )
    .orderBy(
      sql`(${schema.products.brandId} = ${brandId}) desc`,
      asc(schema.products.name),
    )
    .limit(limit);
  return attachOffersAndRatings(joinRefs(rows));
}

/** Products by slug, in the requested order (compare pages). */
export async function getProductsBySlugsWithOffers(
  slugs: string[],
): Promise<ProductWithOffers[]> {
  if (slugs.length === 0) return [];
  const rows = await db
    .select()
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(inArray(schema.products.slug, slugs));
  const bySlug = new Map(
    joinRefs(rows)
      .filter((p) => p.status === "active")
      .map((p) => [p.slug, p]),
  );
  const ordered = slugs
    .map((s) => bySlug.get(s))
    .filter((p): p is ProductWithRefs => Boolean(p));
  return attachOffersAndRatings(ordered);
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
  const rows = await db
    .select({
      review: schema.reviews,
      userName: schema.user.name,
      userUsername: schema.user.username,
    })
    .from(schema.reviews)
    .leftJoin(schema.user, eq(schema.reviews.userId, schema.user.id))
    .where(eq(schema.reviews.productId, productId))
    .orderBy(desc(schema.reviews.createdAt));
  return rows.map((r) => ({
    id: r.review.id,
    userId: r.review.userId,
    userName: r.userName,
    userUsername: r.userUsername,
    rating: r.review.rating,
    body: r.review.body,
    createdAt: r.review.createdAt,
    updatedAt: r.review.updatedAt,
  }));
}

export async function getProductBySlug(slug: string): Promise<ProductWithRefs | undefined> {
  const rows = await db
    .select()
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(eq(schema.products.slug, slug));
  return joinRefs(rows)[0];
}

export async function getProductsByIds(ids: string[]): Promise<ProductWithRefs[]> {
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(inArray(schema.products.id, ids));
  return joinRefs(rows);
}

/**
 * Products by compact `numId` (deterministic /list/[code] URLs). Ids that no
 * longer exist simply don't come back — callers degrade gracefully, mirroring
 * getProductsByIds for stale build references.
 */
export async function getProductsByNumIds(
  numIds: number[],
): Promise<ProductWithRefs[]> {
  if (numIds.length === 0) return [];
  const rows = await db
    .select()
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    // ACTIVE only: /list codes are public and trivially enumerable, so an
    // unfiltered lookup would publish draft/discontinued rows (and link to
    // product pages that 404). Dropped ids surface as "no longer in the
    // catalog" on the list page.
    .where(
      and(
        inArray(schema.products.numId, numIds),
        eq(schema.products.status, "active"),
      ),
    );
  return joinRefs(rows);
}

export async function getOffers(productId: string): Promise<Offer[]> {
  return db.query.offers.findMany({
    where: eq(schema.offers.productId, productId),
    orderBy: asc(schema.offers.priceCents),
  });
}

/** Best displayable price for a product: cheapest in-stock offer, else MSRP. */
export function displayPriceCents(product: Product, offers: Offer[]): number | null {
  const inStock = offers.filter((o) => o.inStock);
  if (inStock.length > 0) return Math.min(...inStock.map((o) => o.priceCents));
  return product.msrpCents ?? null;
}

export async function createBuild(input: {
  items: BuildItem[];
  name?: string;
  source?: string;
  userId?: string;
}): Promise<Build> {
  const slug = buildSlug();
  const [row] = await db
    .insert(schema.builds)
    .values({
      id: `build_${slug}`,
      slug,
      name: input.name ?? null,
      items: input.items,
      source: input.source ?? null,
      userId: input.userId ?? null,
    })
    .returning();
  return row;
}

export async function getBuildsByUser(userId: string): Promise<Build[]> {
  return db.query.builds.findMany({
    where: eq(schema.builds.userId, userId),
    orderBy: desc(schema.builds.createdAt),
  });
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
  const rows = await db
    .select({
      build: schema.builds,
      userName: schema.user.name,
      userUsername: schema.user.username,
    })
    .from(schema.builds)
    .leftJoin(schema.user, eq(schema.builds.userId, schema.user.id))
    .where(eq(schema.builds.slug, slug));
  const row = rows[0];
  if (!row) return undefined;
  const [products, photoRows] = await Promise.all([
    getProductsByIds(row.build.items.map((i) => i.productId)),
    db.query.buildPhotos.findMany({
      where: eq(schema.buildPhotos.buildId, row.build.id),
      orderBy: asc(schema.buildPhotos.createdAt),
      columns: { id: true, url: true },
    }),
  ]);
  return {
    build: row.build,
    products,
    userName: row.userName,
    userUsername: row.userUsername,
    photos: photoRows,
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
  const rows = await db
    .select({
      build: schema.builds,
      userName: schema.user.name,
      userUsername: schema.user.username,
    })
    .from(schema.builds)
    .leftJoin(schema.user, eq(schema.builds.userId, schema.user.id))
    .where(isNotNull(schema.builds.publishedAt))
    .orderBy(desc(schema.builds.publishedAt));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.build.id);
  const [commentRows, voteRows, photoRows] = await Promise.all([
    db
      .select({
        buildId: schema.comments.buildId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.comments)
      .where(inArray(schema.comments.buildId, ids))
      .groupBy(schema.comments.buildId),
    db
      .select({
        buildId: schema.buildVotes.buildId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.buildVotes)
      .where(inArray(schema.buildVotes.buildId, ids))
      .groupBy(schema.buildVotes.buildId),
    db.query.buildPhotos.findMany({
      where: inArray(schema.buildPhotos.buildId, ids),
      orderBy: asc(schema.buildPhotos.createdAt),
      columns: { buildId: true, url: true },
    }),
  ]);
  const commentCounts = new Map(commentRows.map((r) => [r.buildId, r.count]));
  const voteCounts = new Map(voteRows.map((r) => [r.buildId, r.count]));
  const covers = new Map<string, string>();
  for (const photo of photoRows) {
    if (!covers.has(photo.buildId)) covers.set(photo.buildId, photo.url);
  }
  return rows.map((r) => ({
    ...r.build,
    userName: r.userName,
    userUsername: r.userUsername,
    commentCount: commentCounts.get(r.build.id) ?? 0,
    voteCount: voteCounts.get(r.build.id) ?? 0,
    coverUrl: covers.get(r.build.id) ?? null,
  }));
}

/** Slug + publish date for every published build (sitemap). */
export async function getPublishedBuildSlugs(): Promise<
  { slug: string; publishedAt: Date }[]
> {
  const rows = await db
    .select({
      slug: schema.builds.slug,
      publishedAt: schema.builds.publishedAt,
    })
    .from(schema.builds)
    .where(isNotNull(schema.builds.publishedAt))
    .orderBy(desc(schema.builds.publishedAt));
  return rows.filter(
    (r): r is { slug: string; publishedAt: Date } => r.publishedAt !== null,
  );
}

export type PublicProfile = {
  id: string;
  name: string;
  username: string;
  createdAt: Date;
};

export async function getUserByUsername(
  username: string,
): Promise<PublicProfile | undefined> {
  const row = await db.query.user.findFirst({
    where: eq(schema.user.username, username),
    columns: { id: true, name: true, username: true, createdAt: true },
  });
  return row && row.username
    ? { id: row.id, name: row.name, username: row.username, createdAt: row.createdAt }
    : undefined;
}

export type UserReview = {
  id: string;
  rating: number;
  body: string;
  createdAt: Date;
  productName: string;
  productSlug: string;
  categoryId: string;
};

export async function getReviewsByUser(
  userId: string,
  limit = 5,
): Promise<UserReview[]> {
  const rows = await db
    .select({ review: schema.reviews, product: schema.products })
    .from(schema.reviews)
    .innerJoin(schema.products, eq(schema.reviews.productId, schema.products.id))
    .where(eq(schema.reviews.userId, userId))
    .orderBy(desc(schema.reviews.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.review.id,
    rating: r.review.rating,
    body: r.review.body,
    createdAt: r.review.createdAt,
    productName: r.product.name,
    productSlug: r.product.slug,
    categoryId: r.product.categoryId,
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

export async function getBuildComments(
  buildId: string,
): Promise<CommentWithUser[]> {
  const rows = await db
    .select({
      comment: schema.comments,
      userName: schema.user.name,
      userUsername: schema.user.username,
    })
    .from(schema.comments)
    .leftJoin(schema.user, eq(schema.comments.userId, schema.user.id))
    .where(eq(schema.comments.buildId, buildId))
    .orderBy(asc(schema.comments.createdAt));
  return rows.map((r) => ({
    id: r.comment.id,
    userId: r.comment.userId,
    userName: r.userName,
    userUsername: r.userUsername,
    parentId: r.comment.parentId,
    body: r.comment.body,
    createdAt: r.comment.createdAt,
  }));
}

export type GuideWithBuild = Guide & { build: Build };

export async function getPublishedGuides(): Promise<GuideWithBuild[]> {
  const rows = await db
    .select()
    .from(schema.guides)
    .innerJoin(schema.builds, eq(schema.guides.buildId, schema.builds.id))
    .where(eq(schema.guides.published, true))
    .orderBy(asc(schema.guides.sortOrder), asc(schema.guides.createdAt));
  return rows.map((r) => ({ ...r.guides, build: r.builds }));
}

export async function getGuideBySlug(
  slug: string,
): Promise<GuideWithBuild | undefined> {
  const rows = await db
    .select()
    .from(schema.guides)
    .innerJoin(schema.builds, eq(schema.guides.buildId, schema.builds.id))
    .where(eq(schema.guides.slug, slug));
  const row = rows[0];
  return row ? { ...row.guides, build: row.builds } : undefined;
}

/* ------------------------------------------------------------------ */
/* Watchlist                                                          */
/* ------------------------------------------------------------------ */

export type WatchlistRow = {
  alert: {
    id: string;
    thresholdCents: number;
    createdAt: Date;
    triggeredAt: Date | null;
  };
  product: ProductWithOffers;
};

/** Price alerts for one email (the watchlist page), newest first. */
export async function getPriceAlertsForEmail(
  email: string,
): Promise<WatchlistRow[]> {
  const alerts = await db
    .select()
    .from(schema.priceAlerts)
    .where(eq(schema.priceAlerts.email, email))
    .orderBy(desc(schema.priceAlerts.createdAt));
  if (alerts.length === 0) return [];
  const products = await attachOffersAndRatings(
    await getProductsByIds([...new Set(alerts.map((a) => a.productId))]),
  );
  const byId = new Map(products.map((p) => [p.id, p]));
  return alerts.flatMap((a) => {
    const product = byId.get(a.productId);
    return product
      ? [
          {
            alert: {
              id: a.id,
              thresholdCents: a.thresholdCents,
              createdAt: a.createdAt,
              triggeredAt: a.triggeredAt,
            },
            product,
          },
        ]
      : [];
  });
}

export { formatPrice } from "./format";
