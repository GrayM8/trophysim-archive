import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getActiveProducts,
  getActiveProductsWithOffers,
  getCategory,
} from "@/lib/configurator/queries";
import { ChooseClient } from "@/components/configurator/choose-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: categoryId } = await params;
  const category = await getCategory(categoryId);
  if (!category) return {};
  return {
    title: `Choose a ${category.singular} — Rig Configurator | TrophySim`,
    robots: { index: false, follow: true },
  };
}

export default async function ChoosePage({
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
    <main className="mx-auto w-full max-w-6xl px-6 py-10 md:py-12">
      <ChooseClient
        category={category}
        products={products}
        allProducts={allProducts}
      />
    </main>
  );
}
