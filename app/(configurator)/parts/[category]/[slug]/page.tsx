import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  breadcrumbJsonLd,
  canonical,
  jsonLdScript,
  productJsonLd,
} from "@/lib/seo";
import {
  formatPrice,
  formatSpecValue,
  productDisplayName,
} from "@/lib/configurator/format";
import {
  getActiveProductsWithOffers,
  getOffers,
  getProductBySlug,
} from "@/lib/configurator/queries";
import type { Offer } from "@/lib/db/schema";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import type { Platform } from "@/lib/configurator/types";
import { OfferLink } from "@/components/configurator/offer-link";
import { ProductThumb } from "@/components/configurator/product-thumb";
import { BuildFit } from "@/components/configurator/build-fit";
import { CtaBand } from "@/components/sections/cta-band";
import { PriceAlert } from "@/components/configurator/price-alert";
import { PriceHistoryChart } from "@/components/configurator/price-history-chart";
import { ReviewsSection, Stars } from "@/components/configurator/reviews";
import { getProductReviews } from "@/lib/configurator/queries";
import {
  getPriceHistory,
  toDailyBest,
} from "@/lib/configurator/price-history";
import {
  lowercaseCategoryName,
  productCategoryPhrase,
} from "@/lib/configurator/category-copy";

export const revalidate = 300;

// Dedupe the product + offer fetches between generateMetadata and the page
// render — both run in the same request, so each hits the DB once.
const getProductBySlugCached = cache(getProductBySlug);
const getOffersCached = cache(getOffers);

/** Trim to ~max chars at a word boundary for meta descriptions. */
function truncateAtWord(text: string, max = 155): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : max).trimEnd()}…`;
}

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
  const product = await getProductBySlugCached(slug);
  if (!product) return {};
  const offers = await getOffersCached(product.id);
  // Brand + product + category phrase, e.g. "Fanatec CSL DD — Direct Drive
  // Wheelbase Specs & Price". Root layout template appends "| TrophySim".
  const phrase = productCategoryPhrase(
    product.categoryId,
    product.specs,
    product.category.singular,
  );
  const title = `${product.name} — ${phrase} Specs & Price`;
  const best = bestOfferOf(offers);
  const priceCents = best?.priceCents ?? product.msrpCents;
  const description = product.description
    ? truncateAtWord(product.description)
    : `${product.name} ${lowercaseCategoryName(phrase)}: full specs, console compatibility, reviews${
        priceCents !== null
          ? `, and prices from ${formatPrice(priceCents)}`
          : ", and price history"
      } in the TrophySim catalog.`;
  const url = canonical(`/parts/${product.categoryId}/${product.slug}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
    },
  };
}

function bestOfferOf(offers: Offer[]): Offer | undefined {
  const pool = offers.some((o) => o.inStock)
    ? offers.filter((o) => o.inStock)
    : offers;
  return [...pool].sort((a, b) => a.priceCents - b.priceCents)[0];
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category: categoryId, slug } = await params;
  const product = await getProductBySlugCached(slug);
  if (!product || product.categoryId !== categoryId || product.status !== "active") {
    notFound();
  }
  const [offers, categoryProducts, history, reviews] = await Promise.all([
    getOffersCached(product.id),
    getActiveProductsWithOffers(categoryId),
    getPriceHistory(product.id, 90),
    getProductReviews(product.id),
  ]);
  const category = product.category;
  const best = bestOfferOf(offers);
  const ratingCount = reviews.length;
  const ratingAvg =
    ratingCount > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / ratingCount
      : 0;
  // AggregateRating JSON-LD must come from users, not the site itself
  // (Google review-snippet policy) — exclude TrophySim staff notes.
  const userReviews = reviews.filter(
    (r) => r.userUsername !== "trophysim-team",
  );
  const schemaRatingCount = userReviews.length;
  const schemaRatingAvg =
    schemaRatingCount > 0
      ? userReviews.reduce((sum, r) => sum + r.rating, 0) / schemaRatingCount
      : 0;

  const daily = toDailyBest(history);
  const currentCents = best?.priceCents ?? product.msrpCents;
  const isLowest =
    daily.length >= 5 &&
    currentCents !== null &&
    currentCents <= Math.min(...daily.map((d) => d.priceCents));

  const related = categoryProducts
    .filter((p) => p.id !== product.id)
    .sort((a, b) => {
      if (a.brandId === product.brandId && b.brandId !== product.brandId) return -1;
      if (b.brandId === product.brandId && a.brandId !== product.brandId) return 1;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 4);

  const specRows = category.specFields
    .map((field) => {
      const display = formatSpecValue(field, product.specs);
      return display ? { label: field.label, display } : null;
    })
    .filter((row): row is { label: string; display: string } => row !== null);

  return (
    <>
    <main className="mx-auto w-full max-w-6xl px-6 py-12 md:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          productJsonLd(
            product,
            offers,
            schemaRatingCount > 0
              ? { value: schemaRatingAvg, count: schemaRatingCount }
              : undefined,
          ),
        )}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "All Parts", path: "/parts" },
            { name: category.name, path: `/parts/${category.id}` },
            {
              name: product.name,
              path: `/parts/${category.id}/${product.slug}`,
            },
          ]),
        )}
      />

      <nav className="text-xs text-muted-foreground">
        <Link href={`/parts/${category.id}`} className="hover:text-gold">
          {category.name}
        </Link>{" "}
        / {productDisplayName(product.name, product.brand.name)}
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_380px]">
        {/* Left: identity + specs */}
        <div className="min-w-0">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <ProductThumb
              imageUrl={product.imageUrl}
              categoryId={product.categoryId}
              name={product.name}
              size={160}
            />
            <div className="min-w-0">
              <p className="text-sm uppercase tracking-[0.16em] text-muted-foreground">
                {product.brand.name} · {category.singular}
              </p>
              <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight md:text-5xl">
                {productDisplayName(product.name, product.brand.name)}
              </h1>
              {product.description && (
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                  {product.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-2">
                  {(product.platforms as Platform[]).map((platform) => (
                    <span
                      key={platform}
                      className="rounded-sm border border-gold/60 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-gold"
                    >
                      {PLATFORM_LABELS[platform]}
                    </span>
                  ))}
                </span>
                {ratingCount > 0 && (
                  <a href="#reviews" className="flex items-center gap-1.5">
                    <Stars value={ratingAvg} className="size-3.5" />
                    <span className="text-xs text-muted-foreground">
                      {ratingAvg.toFixed(1)} ({ratingCount})
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {specRows.length > 0 && (
            <section className="mt-10">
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

          <section className="mt-10">
            <h2 className="label-spaced text-gold">Price history</h2>
            <div className="mt-3">
              <PriceHistoryChart points={daily} />
            </div>
          </section>

          <section id="reviews" className="mt-10 scroll-mt-32">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="label-spaced text-gold">Reviews</h2>
              {ratingCount > 0 && (
                <span className="flex items-center gap-1.5">
                  <Stars value={ratingAvg} className="size-3.5" />
                  <span className="text-xs text-muted-foreground">
                    {ratingAvg.toFixed(1)} · {ratingCount} review
                    {ratingCount === 1 ? "" : "s"}
                  </span>
                </span>
              )}
            </div>
            <div className="mt-3">
              <ReviewsSection
                productId={product.id}
                productSlug={product.slug}
                productPath={`/parts/${category.id}/${product.slug}`}
                reviews={reviews}
              />
            </div>
          </section>
        </div>

        {/* Right: buy card */}
        <aside className="h-fit space-y-4 lg:sticky lg:top-32">
          <div className="rounded-sm border border-border/70 bg-card p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="label-spaced text-muted-foreground">
                {best ? "Best price" : "MSRP"}
              </span>
              <span className="font-display text-3xl font-semibold tracking-tight">
                {formatPrice(best ? best.priceCents : product.msrpCents)}
              </span>
            </div>
            {best && (
              <p className="mt-1 text-right text-xs text-muted-foreground">
                at {best.vendor}
                {product.msrpCents !== null && best.priceCents < product.msrpCents
                  ? ` · ${formatPrice(product.msrpCents)} MSRP`
                  : ""}
              </p>
            )}
            {isLowest && (
              <p className="mt-2 inline-flex rounded-sm border border-gold/50 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-gold">
                Lowest price in 90 days
              </p>
            )}

            <div className="mt-5">
              <BuildFit product={product} multi={category.multi} />
            </div>
            <PriceAlert
              productId={product.id}
              productSlug={product.slug}
              categoryId={product.categoryId}
              defaultDollars={currentCents !== null ? currentCents / 100 : null}
            />
          </div>

          <div className="rounded-sm border border-border/70 bg-card p-5">
            <span className="label-spaced text-muted-foreground">Where to buy</span>
            {offers.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No vendor listings yet — price shown is manufacturer MSRP.
              </p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 text-left">
                    <th className="py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      Vendor
                    </th>
                    <th className="py-2 text-right text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      Price
                    </th>
                    <th className="w-16 py-2"> </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {offers.map((offer) => (
                    <tr key={offer.id}>
                      <td className="py-2.5">
                        <span className="font-medium">{offer.vendor}</span>
                        <span className="block text-xs text-muted-foreground">
                          {offer.inStock ? "In stock" : "Out of stock"}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-medium">
                        {formatPrice(offer.priceCents)}
                      </td>
                      <td className="py-2.5 text-right">
                        <OfferLink
                          href={offer.url}
                          vendor={offer.vendor}
                          productSlug={product.slug}
                        >
                          Buy
                        </OfferLink>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-4 text-xs text-muted-foreground/70">
              Some links may be affiliate links — TrophySim may earn a
              commission at no cost to you.
            </p>
          </div>
        </aside>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              More {category.name.toLowerCase()}
            </h2>
            <Link
              href={`/parts/${category.id}`}
              className="inline-block bg-gradient-to-r from-gold to-gold bg-no-repeat pb-1 text-xs uppercase tracking-[0.12em] text-gold transition-[background-size] duration-300 ease-out [background-position:0_100%] [background-size:0%_1px] hover:[background-size:100%_1px]"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <Link
                key={p.id}
                href={`/parts/${p.categoryId}/${p.slug}`}
                className="group flex items-center gap-3 rounded-sm border border-border/70 bg-card p-4 transition-colors hover:border-gold/60"
              >
                <ProductThumb
                  imageUrl={p.imageUrl}
                  categoryId={p.categoryId}
                  name={p.name}
                  size={48}
                  zoomable={false}
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium group-hover:text-gold">
                    {p.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {formatPrice(p.bestOffer?.priceCents ?? p.msrpCents)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
    <CtaBand
      eyebrow="The white glove route"
      heading="Want it installed, not just shipped?"
      body="Drop it into a build, or have TrophySim deliver the whole rig — assembled, wired, and calibrated on-site."
      ctaHref="/contact?source=cta-product"
    />
    </>
  );
}
