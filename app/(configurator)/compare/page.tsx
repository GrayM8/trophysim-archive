import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
  formatPrice,
  formatSpecValue,
  productDisplayName,
} from "@/lib/configurator/format";
import { getProductsBySlugsWithOffers } from "@/lib/configurator/queries";
import type { ProductWithOffers } from "@/lib/configurator/queries";
import { ProductThumb } from "@/components/configurator/product-thumb";
import { CtaBand } from "@/components/sections/cta-band";
import { Stars } from "@/components/configurator/reviews";

export const metadata: Metadata = {
  title: "Compare Parts",
  robots: { index: false, follow: false },
};

function displayPriceOf(p: ProductWithOffers): number | null {
  return p.bestOffer?.priceCents ?? p.msrpCents;
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const { p } = await searchParams;
  const slugs = (p ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const fetched = await getProductsBySlugsWithOffers(slugs);
  // Compare only makes sense within one category — keep the first's kin.
  const products =
    fetched.length > 0
      ? fetched.filter((x) => x.categoryId === fetched[0].categoryId)
      : [];

  if (products.length < 2) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Nothing to compare yet
        </h1>
        <p className="mt-3 text-muted-foreground">
          Pick two to four parts from the same category using the checkboxes in
          any parts table.
        </p>
        <Link
          href="/builder"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
        >
          Back to the builder
        </Link>
      </main>
    );
  }

  const category = products[0].category;
  const specFields = category.specFields;
  const differs = (key: string) =>
    new Set(
      products.map((prod) => JSON.stringify(prod.specs[key] ?? null)),
    ).size > 1;

  return (
    <>
    <main className="mx-auto w-full max-w-6xl px-6 py-12 md:py-16">
      <header className="mb-8">
        <nav className="text-xs text-muted-foreground">
          <Link href={`/parts/${category.id}`} className="hover:text-gold">
            {category.name}
          </Link>{" "}
          / Compare
        </nav>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
          Compare {category.name.toLowerCase()}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Rows where the parts differ are marked in gold.
        </p>
      </header>

      <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
        <table className="w-full min-w-[560px] text-xs md:min-w-[640px] md:text-sm">
          <thead>
            <tr className="border-b border-border/60">
              <th className="w-40 px-2.5 py-3 text-left align-bottom text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground md:px-4 md:py-4">
                {category.singular}
              </th>
              {products.map((prod) => (
                <th key={prod.id} className="px-2.5 py-3 text-left align-bottom md:px-4 md:py-4">
                  <ProductThumb
                    imageUrl={prod.imageUrl}
                    categoryId={prod.categoryId}
                    name={prod.name}
                    size={56}
                  />
                  <span className="mt-2 block text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    {prod.brand.name}
                  </span>
                  <Link
                    href={`/parts/${prod.categoryId}/${prod.slug}`}
                    className="block font-display text-base font-semibold tracking-tight hover:text-gold"
                  >
                    {productDisplayName(prod.name, prod.brand.name)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            <CompareRow label="Price" highlight={false}>
              {products.map((prod) => (
                <td key={prod.id} className="px-2.5 py-2 font-medium md:px-4 md:py-3">
                  {formatPrice(displayPriceOf(prod))}
                  {prod.bestOffer && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      at {prod.bestOffer.vendor}
                    </span>
                  )}
                </td>
              ))}
            </CompareRow>
            <CompareRow label="Rating" highlight={false}>
              {products.map((prod) => (
                <td key={prod.id} className="px-2.5 py-2 md:px-4 md:py-3">
                  {prod.ratingCount > 0 && prod.ratingAvg !== null ? (
                    <span className="flex items-center gap-1.5">
                      <Stars value={prod.ratingAvg} className="size-3.5" />
                      <span className="text-xs text-muted-foreground">
                        ({prod.ratingCount})
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground/60">—</span>
                  )}
                </td>
              ))}
            </CompareRow>
            <CompareRow label="Availability" highlight={false}>
              {products.map((prod) => (
                <td key={prod.id} className="px-2.5 py-2 md:px-4 md:py-3">
                  {prod.bestOffer ? (
                    prod.bestOffer.inStock ? (
                      "In stock"
                    ) : (
                      <span className="text-muted-foreground">Out of stock</span>
                    )
                  ) : (
                    <span className="text-muted-foreground/60">—</span>
                  )}
                </td>
              ))}
            </CompareRow>
            {specFields.map((field) => (
              <CompareRow
                key={field.key}
                label={field.label}
                highlight={differs(field.key)}
              >
                {products.map((prod) => (
                  <td key={prod.id} className="px-2.5 py-2 text-foreground/90 md:px-4 md:py-3">
                    {formatSpecValue(field, prod.specs) || (
                      <span className="text-muted-foreground/60">—</span>
                    )}
                  </td>
                ))}
              </CompareRow>
            ))}
            <tr>
              <td className="px-4 py-4" />
              {products.map((prod) => (
                <td key={prod.id} className="px-4 py-4">
                  <Link
                    href={`/builder?add=${prod.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-gold bg-gold px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
                  >
                    <Plus className="size-3.5" />
                    <span className="md:hidden">Add</span>
                    <span className="hidden md:inline">Add to build</span>
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
    <CtaBand
      eyebrow="Still torn?"
      heading="Can't decide? You don't have to."
      body="Tell us how and what you drive — we'll pick the right part, then source, install, and calibrate it as part of a complete rig."
      ctaHref="/contact?source=cta-compare"
    />
    </>
  );
}

function CompareRow({
  label,
  highlight,
  children,
}: {
  label: string;
  highlight: boolean;
  children: React.ReactNode;
}) {
  return (
    <tr className={highlight ? "bg-gold/5" : undefined}>
      <td className="px-2.5 py-2 text-muted-foreground md:px-4 md:py-3">
        <span className="inline-flex items-center gap-1.5">
          {highlight && (
            <span aria-hidden className="size-1.5 rounded-full bg-gold" />
          )}
          {label}
        </span>
      </td>
      {children}
    </tr>
  );
}
