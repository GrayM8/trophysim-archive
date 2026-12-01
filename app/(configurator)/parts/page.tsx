import type { Metadata } from "next";
import { cache } from "react";
import {
  breadcrumbJsonLd,
  canonical,
  itemListJsonLd,
  jsonLdScript,
  ogImage,
} from "@/lib/seo";
import {
  getActiveProductsWithOffers,
  toCatalogProduct,
  getCategories,
} from "@/lib/configurator/queries";
import { ALL_PARTS_INTRO } from "@/lib/configurator/category-copy";
import { AllPartsClient } from "@/components/configurator/all-parts-client";
import { CtaBand } from "@/components/sections/cta-band";

// ARCHIVE: static JSON snapshot — no revalidation needed.

// Shared between generateMetadata and the page render — one DB round trip.
const getCatalogCached = cache(() => getActiveProductsWithOffers());
const getCategoriesCached = cache(getCategories);

// Root layout template appends "| TrophySim".
const title = "All Sim Racing Parts — Compare Every Part & Price";

export async function generateMetadata(): Promise<Metadata> {
  const [products, categories] = await Promise.all([
    getCatalogCached(),
    getCategoriesCached(),
  ]);
  // Live counts from the same rows the table renders.
  const description =
    products.length > 0
      ? `Compare ${products.length} sim racing parts across ${categories.length} categories — wheelbases, pedals, cockpits, and more — with live prices, ratings, and build compatibility.`
      : "The complete TrophySim catalog in one table — wheelbases, wheels, pedals, cockpits, displays, and more. Search every part, filter by category, and compare best prices.";
  return {
    title,
    description,
    alternates: { canonical: canonical("/parts") },
    openGraph: { ...ogImage, title, description, url: canonical("/parts") },
  };
}

export default async function AllPartsPage() {
  const [products, categories] = await Promise.all([
    getCatalogCached(),
    getCategoriesCached(),
  ]);

  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-6 py-10 md:py-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "All parts", path: "/parts" },
            ]),
          )}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(
            itemListJsonLd(
              "All Sim Racing Parts",
              products.map((p) => ({
                name: p.name,
                path: `/parts/${p.categoryId}/${p.slug}`,
              })),
            ),
          )}
        />
        <AllPartsClient
          products={products.map(toCatalogProduct)}
          categories={categories}
        />

        {/* Catalog intro — single source in lib/configurator/category-copy.ts. */}
        <section className="mt-16 max-w-3xl border-t border-border/60 pt-10">
          <span className="label-spaced text-gold">About this catalog</span>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight md:text-3xl">
            Every sim racing part, one comparison table
          </h2>
          <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
            {ALL_PARTS_INTRO.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </section>
      </main>
      <CtaBand
        eyebrow="White glove option"
        heading="Every part here, installed and tuned."
        body="Anything in this catalog can arrive as a finished rig — sourced, assembled, wired, and calibrated by TrophySim."
        ctaHref="/contact?source=cta-all-parts"
      />
    </>
  );
}
