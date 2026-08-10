import { and, asc, count, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Brand, Category, Product } from "@/lib/db/schema";

/**
 * Admin-only query helpers. Public catalog queries live in
 * lib/configurator/queries.ts — these differ in that they include every
 * status (draft/discontinued) and aggregate counts for the admin tables.
 */

export type AdminProductRow = Product & {
  brand: Brand;
  category: Category;
  offerCount: number;
};

export const ADMIN_PRODUCT_SORTS = [
  "name",
  "brand",
  "category",
  "status",
  "msrp",
  "offers",
] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];

/** Mirrors the products.status column enum. */
export type ProductStatus = Product["status"];

export type AdminProductQuery = {
  categoryId?: string;
  q?: string;
  /** draft | active | discontinued — the dashboard deep-links `?status=draft`. */
  status?: ProductStatus;
  /** Only products with no image, for the dashboard's missing-image queue. */
  missingImage?: boolean;
  sort?: AdminProductSort;
  dir?: "asc" | "desc";
  page?: number;
  per?: number;
};

export async function getAdminProducts({
  categoryId,
  q,
  status,
  missingImage,
  sort = "category",
  dir = "asc",
  page = 1,
  per = 25,
}: AdminProductQuery = {}): Promise<{ rows: AdminProductRow[]; total: number }> {
  const filters: SQL[] = [];
  if (categoryId) filters.push(eq(schema.products.categoryId, categoryId));
  if (status) filters.push(eq(schema.products.status, status));
  if (missingImage) filters.push(isNull(schema.products.imageUrl));
  if (q) {
    const like = `%${q}%`;
    const match = or(
      ilike(schema.products.name, like),
      ilike(schema.products.slug, like),
      ilike(schema.brands.name, like),
    );
    if (match) filters.push(match);
  }
  const where = filters.length ? and(...filters) : undefined;

  const d = dir === "desc" ? desc : asc;
  const orderCols: SQL[] = (() => {
    switch (sort) {
      case "name":
        return [d(schema.products.name)];
      case "brand":
        return [d(schema.brands.name), asc(schema.products.name)];
      case "status":
        return [d(schema.products.status), asc(schema.products.name)];
      case "msrp":
        return [
          dir === "desc"
            ? sql`${schema.products.msrpCents} DESC NULLS LAST`
            : sql`${schema.products.msrpCents} ASC NULLS LAST`,
        ];
      case "offers":
        return [
          dir === "desc"
            ? sql`count(${schema.offers.id}) DESC`
            : sql`count(${schema.offers.id}) ASC`,
        ];
      default:
        return [
          d(schema.categories.sortOrder),
          asc(schema.brands.name),
          asc(schema.products.name),
        ];
    }
  })();

  const [rows, totals] = await Promise.all([
    db
      .select({
        product: schema.products,
        brand: schema.brands,
        category: schema.categories,
        offerCount: count(schema.offers.id),
      })
      .from(schema.products)
      .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
      .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
      .leftJoin(schema.offers, eq(schema.offers.productId, schema.products.id))
      .where(where)
      .groupBy(schema.products.id, schema.brands.id, schema.categories.id)
      .orderBy(...orderCols, asc(schema.products.id))
      .limit(per)
      .offset((page - 1) * per),
    db
      .select({ value: count() })
      .from(schema.products)
      .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
      .where(where),
  ]);

  return {
    rows: rows.map((r) => ({
      ...r.product,
      brand: r.brand,
      category: r.category,
      offerCount: r.offerCount,
    })),
    total: totals[0]?.value ?? 0,
  };
}

export async function getAdminProduct(
  id: string,
): Promise<{ product: Product; brand: Brand; category: Category } | undefined> {
  const rows = await db
    .select({
      product: schema.products,
      brand: schema.brands,
      category: schema.categories,
    })
    .from(schema.products)
    .innerJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(eq(schema.products.id, id));
  return rows[0];
}

export type BrandWithCount = Brand & { productCount: number };

export async function getBrandsWithCounts(): Promise<BrandWithCount[]> {
  const rows = await db
    .select({
      brand: schema.brands,
      productCount: count(schema.products.id),
    })
    .from(schema.brands)
    .leftJoin(schema.products, eq(schema.products.brandId, schema.brands.id))
    .groupBy(schema.brands.id)
    .orderBy(asc(schema.brands.name));
  return rows.map((r) => ({ ...r.brand, productCount: r.productCount }));
}
