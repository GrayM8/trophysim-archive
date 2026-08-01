import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { breadcrumbJsonLd, canonical, jsonLdScript } from "@/lib/seo";
import { getActiveProducts, getCategories } from "@/lib/configurator/queries";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Sim Racing Parts Catalog | TrophySim",
  description:
    "Browse wheelbases, wheels, pedals, cockpits, and more — with honest specs, console compatibility, and prices. Every part feeds the TrophySim rig configurator.",
  alternates: { canonical: canonical("/configurator/parts") },
};

export default async function PartsIndexPage() {
  const [categories, products] = await Promise.all([
    getCategories(),
    getActiveProducts(),
  ]);
  const counts = new Map<string, number>();
  for (const p of products) {
    counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Rig Configurator", path: "/configurator" },
            { name: "Parts", path: "/configurator/parts" },
          ]),
        )}
      />
      <header className="mb-10 max-w-2xl">
        <span className="label-spaced text-gold">Parts catalog</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Every part, straight specs.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Browse by category, or jump into the{" "}
          <Link href="/configurator" className="text-gold underline underline-offset-4">
            configurator
          </Link>{" "}
          and build the whole rig.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/configurator/parts/${category.id}`}
            className="group rounded-sm border border-border/70 bg-card p-6 transition-colors hover:border-gold/60"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-semibold tracking-tight">
                {category.name}
              </h2>
              <span className="text-xs text-muted-foreground">
                {counts.get(category.id) ?? 0}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {category.description}
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.12em] text-gold">
              Browse
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
