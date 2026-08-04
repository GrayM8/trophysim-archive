import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { breadcrumbJsonLd, canonical, jsonLdScript } from "@/lib/seo";
import {
  getActiveProducts,
  getActiveProductsWithOffers,
  getCategories,
  getCategory,
} from "@/lib/configurator/queries";
import { ChooseClient } from "@/components/configurator/choose-client";
import { CtaBand } from "@/components/sections/cta-band";

export const revalidate = 300;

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
  const category = await getCategory(categoryId);
  if (!category) return {};
  return {
    title: `Sim Racing ${category.name} — Compare Specs & Prices | TrophySim`,
    description: `${category.description} Filter by brand, specs, and build compatibility — then drop one straight into your rig build.`,
    alternates: { canonical: canonical(`/parts/${category.id}`) },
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

  const [products, allProducts] = await Promise.all([
    getActiveProductsWithOffers(category.id),
    getActiveProducts(),
  ]);

  return (
    <>
    <main className="mx-auto w-full max-w-7xl px-6 py-10 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: category.name, path: `/parts/${category.id}` },
          ]),
        )}
      />
      <ChooseClient
        category={category}
        products={products}
        allProducts={allProducts}
      />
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
