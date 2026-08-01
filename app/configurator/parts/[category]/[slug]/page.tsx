import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import {
  breadcrumbJsonLd,
  canonical,
  jsonLdScript,
  productJsonLd,
} from "@/lib/seo";
import { formatPrice, productDisplayName } from "@/lib/configurator/format";
import { getOffers, getProductBySlug } from "@/lib/configurator/queries";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import type { Platform } from "@/lib/configurator/types";
import { OfferLink } from "@/components/configurator/offer-link";

export const revalidate = 300;

export async function generateStaticParams() {
  const { getActiveProducts } = await import("@/lib/configurator/queries");
  const products = await getActiveProducts();
  return products.map((p) => ({ category: p.categoryId, slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return {
    title: `${product.name} — Specs, Compatibility & Price | TrophySim`,
    description:
      product.description ??
      `${product.name}: specs, console compatibility, and pricing in the TrophySim sim racing parts catalog.`,
    alternates: {
      canonical: canonical(`/configurator/parts/${product.categoryId}/${product.slug}`),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category: categoryId, slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || product.categoryId !== categoryId || product.status !== "active") {
    notFound();
  }
  const offers = await getOffers(product.id);
  const category = product.category;

  const specRows = category.specFields
    .map((field) => {
      const value = product.specs[field.key];
      if (value === undefined || value === null || value === "") return null;
      let display: string;
      if (value === true) display = "Yes";
      else if (value === false) display = "No";
      else if (Array.isArray(value)) display = value.join(", ");
      else display = `${value}${field.unit ? ` ${field.unit}` : ""}`;
      return { label: field.label, display };
    })
    .filter((row): row is { label: string; display: string } => row !== null);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(productJsonLd(product, offers))}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Parts", path: "/configurator/parts" },
            { name: category.name, path: `/configurator/parts/${category.id}` },
            {
              name: product.name,
              path: `/configurator/parts/${category.id}/${product.slug}`,
            },
          ]),
        )}
      />

      <nav className="text-xs text-muted-foreground">
        <Link href="/configurator/parts" className="hover:text-gold">
          Parts
        </Link>{" "}
        /{" "}
        <Link href={`/configurator/parts/${category.id}`} className="hover:text-gold">
          {category.name}
        </Link>{" "}
        / {product.name}
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="text-sm uppercase tracking-[0.16em] text-muted-foreground">
            {product.brand.name}
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            {productDisplayName(product.name, product.brand.name)}
          </h1>
          {product.description && (
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          )}

          {specRows.length > 0 && (
            <section className="mt-8">
              <h2 className="label-spaced text-gold">Specifications</h2>
              <dl className="mt-3 divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-2 gap-4 px-5 py-3 text-sm"
                  >
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="font-medium">{row.display}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-sm border border-border/70 bg-card p-5">
            <div className="flex items-baseline justify-between">
              <span className="label-spaced text-muted-foreground">MSRP</span>
              <span className="font-display text-3xl font-semibold tracking-tight">
                {formatPrice(product.msrpCents)}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {(product.platforms as Platform[]).map((platform) => (
                <span
                  key={platform}
                  className="rounded-sm border border-gold/60 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-gold"
                >
                  {PLATFORM_LABELS[platform]}
                </span>
              ))}
            </div>

            <Link
              href={`/configurator?add=${product.id}`}
              className="group mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
            >
              <Plus className="size-4" />
              Add to build
            </Link>
          </div>

          {offers.length > 0 && (
            <div className="rounded-sm border border-border/70 bg-card p-5">
              <span className="label-spaced text-muted-foreground">Where to buy</span>
              <ul className="mt-3 space-y-3">
                {offers.map((offer) => (
                  <li
                    key={offer.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <OfferLink
                      href={offer.url}
                      vendor={offer.vendor}
                      productSlug={product.slug}
                    >
                      {offer.vendor}
                    </OfferLink>
                    <span className={offer.inStock ? "font-medium" : "text-muted-foreground line-through"}>
                      {formatPrice(offer.priceCents)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground/70">
                Some links may be affiliate links — TrophySim may earn a
                commission at no cost to you.
              </p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
