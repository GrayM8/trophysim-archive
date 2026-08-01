import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbJsonLd, canonical, jsonLdScript } from "@/lib/seo";
import {
  formatPrice,
  humanizeSpecValue,
  productDisplayName,
} from "@/lib/configurator/format";
import { ProductThumb } from "@/components/configurator/product-thumb";
import {
  getActiveProducts,
  getCategory,
} from "@/lib/configurator/queries";
import type { Category } from "@/lib/db/schema";
import type { ProductWithRefs } from "@/lib/configurator/queries";

export const revalidate = 300;

export async function generateStaticParams() {
  const { getCategories } = await import("@/lib/configurator/queries");
  const categories = await getCategories();
  return categories.map((c) => ({ category: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: categoryId } = await params;
  const category = await getCategory(categoryId);
  if (!category) return {};
  return {
    title: `Sim Racing ${category.name} — Specs & Compatibility | TrophySim`,
    description: `${category.description} Compare specs, console support, and prices, then drop one into the TrophySim rig configurator.`,
    alternates: { canonical: canonical(`/configurator/parts/${category.id}`) },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: categoryId } = await params;
  const category = await getCategory(categoryId);
  if (!category) notFound();
  const products = await getActiveProducts(category.id);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Rig Configurator", path: "/configurator" },
            { name: "Parts", path: "/configurator/parts" },
            { name: category.name, path: `/configurator/parts/${category.id}` },
          ]),
        )}
      />
      <header className="mb-10 max-w-2xl">
        <nav className="text-xs text-muted-foreground">
          <Link href="/configurator/parts" className="hover:text-gold">
            Parts
          </Link>{" "}
          / {category.name}
        </nav>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-6xl">
          {category.name}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{category.description}</p>
      </header>

      {products.length === 0 ? (
        <p className="rounded-sm border border-border/70 bg-card p-8 text-muted-foreground">
          Nothing here yet — the catalog is growing. Check back soon.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} category={category} />
          ))}
        </div>
      )}
    </main>
  );
}

function ProductCard({
  product,
  category,
}: {
  product: ProductWithRefs;
  category: Category;
}) {
  const chips: string[] = [];
  for (const field of category.specFields) {
    if (chips.length >= 3) break;
    const value = product.specs[field.key];
    if (value === undefined || value === null || value === "" || value === false) continue;
    if (value === true) chips.push(field.label);
    else if (Array.isArray(value)) chips.push(value.map(humanizeSpecValue).join("/"));
    else if (field.type === "select") chips.push(humanizeSpecValue(String(value)));
    else chips.push(`${value}${field.unit ?? ""}`);
  }

  return (
    <Link
      href={`/configurator/parts/${product.categoryId}/${product.slug}`}
      className="group flex flex-col justify-between rounded-sm border border-border/70 bg-card p-6 transition-colors hover:border-gold/60"
    >
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <ProductThumb
            imageUrl={product.imageUrl}
            categoryId={product.categoryId}
            name={product.name}
            size={56}
          />
        </div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {product.brand.name}
        </p>
        <h2 className="mt-1 font-display text-xl font-semibold tracking-tight group-hover:text-gold">
          {productDisplayName(product.name, product.brand.name)}
        </h2>
        {chips.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">{chips.join(" · ")}</p>
        )}
      </div>
      <p className="mt-4 text-sm font-medium">{formatPrice(product.msrpCents)}</p>
    </Link>
  );
}
