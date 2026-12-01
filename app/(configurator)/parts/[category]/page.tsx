import type { Metadata } from "next";
import { Fragment, cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  breadcrumbJsonLd,
  canonical,
  itemListJsonLd,
  jsonLdScript,
  ogImage,
} from "@/lib/seo";
import {
  getActiveProducts,
  getActiveProductsWithOffers,
  toCatalogProduct,
  toRulesProduct,
  getCategories,
  getCategory,
} from "@/lib/configurator/queries";
import { formatPrice } from "@/lib/configurator/format";
import {
  CATEGORY_COPY,
  RELATED_CATEGORIES,
  lowercaseCategoryName,
} from "@/lib/configurator/category-copy";
import { CATEGORY_DEFS } from "@/lib/configurator/specs";
import { ChooseClient } from "@/components/configurator/choose-client";
import { CtaBand } from "@/components/sections/cta-band";

// ARCHIVE: static JSON snapshot — no revalidation needed.

// Rows the choose table server-renders: the Suspense fallback shows page 1
// with defaults (price-asc, DEFAULT_PER rows). Mirrors DEFAULT_PER in
// components/configurator/choose-client.tsx — that module is "use client",
// so its exports can't be imported into this server component. Keep in sync.
const FIRST_PAGE_SIZE = 25;

// Dedupe the category + product fetches between generateMetadata and the
// page render — both run in the same request, so each hits the DB once.
const getCategoryCached = cache(getCategory);
const getCategoryProductsCached = cache((categoryId: string) =>
  getActiveProductsWithOffers(categoryId),
);

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ category: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: categoryId } = await params;
  const category = await getCategoryCached(categoryId);
  if (!category) return {};
  const products = await getCategoryProductsCached(categoryId);

  // Root layout template appends "| TrophySim".
  const title = `Sim Racing ${category.name} — Compare Specs & Prices`;

  // Live count + price range from the same rows the table renders.
  const lowerName = lowercaseCategoryName(category.name);
  const prices = products
    .map((p) => p.bestOffer?.priceCents ?? p.msrpCents)
    .filter((cents): cents is number => cents !== null);
  const description =
    products.length > 0
      ? prices.length > 0
        ? `Compare ${products.length} sim racing ${lowerName} from ${formatPrice(Math.min(...prices))} to ${formatPrice(Math.max(...prices))}. Filter by brand and specs, check build compatibility, track best prices.`
        : `Compare ${products.length} sim racing ${lowerName}. Filter by brand and specs, check build compatibility, and track best prices across vendors.`
      : [
          category.description,
          "Filter by brand, specs, and build compatibility — then drop one straight into your rig build.",
        ]
          .filter(Boolean)
          .join(" ");

  const url = canonical(`/parts/${category.id}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...ogImage, title, description, url },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: categoryId } = await params;
  const category = await getCategoryCached(categoryId);
  if (!category) notFound();

  const [products, allProducts] = await Promise.all([
    getCategoryProductsCached(category.id),
    getActiveProducts(),
  ]);

  // The ItemList schema must only declare products present in the served
  // HTML: the first page of the choose table, in its default sort (price
  // ascending — same ordering ChooseClient applies before slicing).
  const firstPageProducts = [...products]
    .sort((a, b) => {
      const pa = a.bestOffer?.priceCents ?? a.msrpCents ?? Number.MAX_SAFE_INTEGER;
      const pb = b.bestOffer?.priceCents ?? b.msrpCents ?? Number.MAX_SAFE_INTEGER;
      return pa - pb;
    })
    .slice(0, FIRST_PAGE_SIZE);

  const copy = CATEGORY_COPY[category.id];
  const related = (RELATED_CATEGORIES[category.id] ?? [])
    .map((id) => CATEGORY_DEFS.find((c) => c.id === id))
    .filter((c): c is (typeof CATEGORY_DEFS)[number] => Boolean(c));

  return (
    <>
    <main className="mx-auto w-full max-w-7xl px-6 py-10 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "All Parts", path: "/parts" },
            { name: category.name, path: `/parts/${category.id}` },
          ]),
        )}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          itemListJsonLd(
            `Sim Racing ${category.name}`,
            firstPageProducts.map((p) => ({
              name: p.name,
              path: `/parts/${p.categoryId}/${p.slug}`,
            })),
          ),
        )}
      />
      <ChooseClient
        category={category}
        products={products.map(toCatalogProduct)}
        // Whole catalog, slimmed to what the client-side compat filter's
        // rules engine reads — full rows serialized ~10× the bytes here.
        allProducts={allProducts.map(toRulesProduct)}
      />

      {/* Buying guidance — single source with metadata (lib/configurator/category-copy.ts). */}
      {copy && (
        <section className="mt-16 max-w-3xl border-t border-border/60 pt-10">
          <span className="label-spaced text-gold">Buying guide</span>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight md:text-3xl">
            {copy.heading}
          </h2>
          <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
            {copy.intro.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <nav
          aria-label="Related categories"
          className="mt-8 text-sm text-muted-foreground"
        >
          Related:{" "}
          {related.map((c, i) => (
            <Fragment key={c.id}>
              {i > 0 && <span aria-hidden> · </span>}
              <Link
                href={`/parts/${c.id}`}
                className="text-gold underline underline-offset-4 transition-colors hover:text-foreground"
              >
                {c.name}
              </Link>
            </Fragment>
          ))}
        </nav>
      )}
    </main>
    <CtaBand
      eyebrow="White glove option"
      heading={`${category.name}, installed and tuned.`}
      body="Every part in this catalog can arrive as a finished rig — sourced, assembled, wired, and calibrated by TrophySim."
      ctaHref="/contact?source=cta-parts"
    />
    </>
  );
}
