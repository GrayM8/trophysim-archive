import { asc, eq, inArray } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { db, schema } from "@/lib/db";
import type { Brand, Build, Category, Offer, Product } from "@/lib/db/schema";
import type { BuildItem } from "./types";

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
    })
    .returning();
  return row;
}

export async function getBuildBySlug(slug: string): Promise<
  | { build: Build; products: ProductWithRefs[] }
  | undefined
> {
  const build = await db.query.builds.findFirst({
    where: eq(schema.builds.slug, slug),
  });
  if (!build) return undefined;
  const products = await getProductsByIds(build.items.map((i) => i.productId));
  return { build, products };
}

export { formatPrice } from "./format";
