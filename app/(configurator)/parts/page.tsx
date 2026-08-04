import type { Metadata } from "next";
import {
  breadcrumbJsonLd,
  canonical,
  itemListJsonLd,
  jsonLdScript,
} from "@/lib/seo";
import {
  getActiveProductsWithOffers,
  getCategories,
} from "@/lib/configurator/queries";
import { AllPartsClient } from "@/components/configurator/all-parts-client";
import { CtaBand } from "@/components/sections/cta-band";

export const revalidate = 300;

// Root layout template appends "| TrophySim".
const title = "All Sim Racing Parts — Compare Every Part & Price";
const description =
  "The complete TrophySim catalog in one table — wheelbases, wheels, pedals, cockpits, displays, and more. Search every part, filter by category, and compare best prices.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: canonical("/parts") },
  openGraph: { title, description, url: canonical("/parts") },
};

export default async function AllPartsPage() {
  const [products, categories] = await Promise.all([
    getActiveProductsWithOffers(),
    getCategories(),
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
        <AllPartsClient products={products} categories={categories} />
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
