import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Pencil, Wrench } from "lucide-react";
import { breadcrumbJsonLd, canonical, jsonLdScript, ogImage } from "@/lib/seo";
import { formatPrice } from "@/lib/configurator/format";
import {
  getCategories,
  getGuideBySlug,
  getProductsByIds,
  getPublishedGuides,
} from "@/lib/configurator/queries";
import { resolvePlatforms } from "@/lib/configurator/rules";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import type { Platform } from "@/lib/configurator/types";

export const revalidate = 300;

export async function generateStaticParams() {
  const guides = await getPublishedGuides();
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide || !guide.published) return {};
  // Root layout template appends "| TrophySim".
  const title = `${guide.title} — Sim Racing Build Guide`;
  const description = guide.blurb.slice(0, 160);
  const url = canonical(`/guides/${guide.slug}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...ogImage, title, description, url },
  };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [guide, categories] = await Promise.all([
    getGuideBySlug(slug),
    getCategories(),
  ]);
  if (!guide || !guide.published) notFound();

  const products = await getProductsByIds(
    guide.build.items.map((i) => i.productId),
  );
  const totalCents = products.reduce((sum, p) => sum + (p.msrpCents ?? 0), 0);
  const platforms = resolvePlatforms(products);
  const categoryOrder = new Map(categories.map((c) => [c.id, c.sortOrder]));
  const sorted = [...products].sort(
    (a, b) =>
      (categoryOrder.get(a.categoryId) ?? 99) -
      (categoryOrder.get(b.categoryId) ?? 99),
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Build Guides", path: "/guides" },
            { name: guide.title, path: `/guides/${guide.slug}` },
          ]),
        )}
      />
      <header className="mb-8">
        <nav className="text-xs text-muted-foreground">
          <Link href="/guides" className="hover:text-gold">
            Build Guides
          </Link>{" "}
          / {guide.title}
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {guide.tier && (
            <span className="rounded-sm border border-gold/60 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-gold">
              {guide.tier}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            {platforms.map((platform: Platform) => (
              <span
                key={platform}
                className="rounded-sm border border-border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-muted-foreground"
              >
                {PLATFORM_LABELS[platform]}
              </span>
            ))}
          </span>
        </div>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          {guide.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {guide.blurb}
        </p>
      </header>

      <div className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
        {sorted.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-3 px-5 py-3"
          >
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                {p.category.singular}
              </p>
              <Link
                href={`/parts/${p.categoryId}/${p.slug}`}
                className="block truncate text-sm font-medium hover:text-gold"
              >
                {p.name}
              </Link>
            </div>
            <span className="shrink-0 text-sm font-medium">
              {formatPrice(p.msrpCents)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-sm font-medium">Total (hardware MSRP)</span>
          <span className="font-display text-xl font-semibold">
            {formatPrice(totalCents)}
          </span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={`/contact?source=guide-${guide.slug}&build=${guide.build.slug}`}
          className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
        >
          Get this built
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link
          href={`/builder?load=${guide.build.slug}`}
          className="inline-flex h-12 items-center gap-2 rounded-sm border border-border px-8 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
        >
          <Pencil className="size-4" />
          Open in builder
        </Link>
      </div>

      {guide.tier && (
        <p className="mt-8 flex items-start gap-2 rounded-sm border border-border/70 bg-card px-5 py-4 text-sm text-muted-foreground">
          <Wrench className="mt-0.5 size-4 shrink-0 text-gold" />
          <span>
            Prefer it delivered and calibrated? This build mirrors our{" "}
            <Link href="/services" className="font-medium text-gold underline underline-offset-4">
              {guide.tier} package
            </Link>{" "}
            — we source, install, and tune the whole thing.
          </span>
        </p>
      )}

      <p className="mt-6 text-xs text-muted-foreground/70">
        Prices are manufacturer MSRPs for planning. Curated by TrophySim.
      </p>
    </main>
  );
}
