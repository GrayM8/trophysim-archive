import { asc, count, eq } from "drizzle-orm";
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

export async function getAdminProducts(categoryId?: string): Promise<AdminProductRow[]> {
  const rows = await db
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
    .where(categoryId ? eq(schema.products.categoryId, categoryId) : undefined)
    .groupBy(schema.products.id, schema.brands.id, schema.categories.id)
    .orderBy(
      asc(schema.categories.sortOrder),
      asc(schema.brands.name),
      asc(schema.products.name),
    );
  return rows.map((r) => ({
    ...r.product,
    brand: r.brand,
    category: r.category,
    offerCount: r.offerCount,
  }));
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
