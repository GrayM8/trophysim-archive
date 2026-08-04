import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, Pencil } from "lucide-react";
import { formatPrice } from "@/lib/configurator/format";
import { decodeListCode } from "@/lib/configurator/list-code";
import {
  getActiveProducts,
  getCategories,
  getProductsByNumIds,
} from "@/lib/configurator/queries";
import type { ProductWithRefs } from "@/lib/configurator/queries";
import { evaluateBuild } from "@/lib/configurator/rules";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import type { Platform } from "@/lib/configurator/types";
import { getCombinedPriceHistory } from "@/lib/configurator/price-history";
import { PriceHistoryChart } from "@/components/configurator/price-history-chart";
import { ProductThumb } from "@/components/configurator/product-thumb";
import { VerdictMessage } from "@/components/configurator/verdict-message";

// Content-addressed pages are pure functions of the URL — same ISR window
// as build permalinks.
export const revalidate = 3600;

type ListRow = { product: ProductWithRefs; quantity: number };

/**
 * Decode the code and resolve its products, once per request (shared by
 * generateMetadata and the page). null = malformed/unsupported code.
 * numIds that no longer resolve are counted, never fatal.
 */
const resolveList = cache(
  async (
    code: string,
  ): Promise<{ rows: ListRow[]; itemCount: number; missingCount: number } | null> => {
    const decoded = decodeListCode(code);
    if (!decoded) return null;
    const products = await getProductsByNumIds(
      decoded.items.map((i) => i.numId),
    );
    const qtyByNumId = new Map(
      decoded.items.map((i) => [i.numId, i.quantity]),
    );
    const rows = products.map((product) => ({
      product,
      quantity: qtyByNumId.get(product.numId) ?? 1,
    }));
    return {
      rows,
      itemCount: decoded.items.length,
      missingCount: decoded.items.length - rows.length,
    };
  },
);

function totalCentsOf(rows: ListRow[]): number {
  return rows.reduce(
    (sum, r) => sum + (r.product.msrpCents ?? 0) * r.quantity,
    0,
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const resolved = await resolveList(code);
  const partCount = resolved?.rows.reduce((sum, r) => sum + r.quantity, 0) ?? 0;
  const totalCents = resolved ? totalCentsOf(resolved.rows) : 0;
  let description =
    "A deterministic sim rig parts list — same parts, same link, always.";
  if (resolved && resolved.itemCount === 0) {
    description = "An empty parts list — spec your rig in the TrophySim builder.";
  } else if (resolved && partCount > 0) {
    description = `A ${partCount}-part sim rig spec${
      totalCents > 0 ? ` — ${formatPrice(totalCents)} as configured` : ""
    }.`;
  }
  return {
    // Root layout template appends "| TrophySim".
    title: "Parts list",
    description,
    // The code space is infinite (every parts combination is a URL) — keep
    // it out of the index; links out are still worth following.
    robots: { index: false, follow: true },
  };
}

export default async function ListPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const resolved = await resolveList(code);
  if (!resolved) notFound();

  if (resolved.itemCount === 0) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
        <span className="label-spaced text-gold">Parts list</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          An empty parts list
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
          Every build starts somewhere. Spec your rig in the builder — the
          list writes its own permanent link as you go.
        </p>
        <div className="mt-8">
          <Link
            href="/builder"
            className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Start building
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </main>
    );
  }

  const [categories, catalog] = await Promise.all([
    getCategories(),
    getActiveProducts(),
  ]);
  const { rows, missingCount } = resolved;
  const products = rows.map((r) => r.product);
  const combinedHistory = await getCombinedPriceHistory(
    products.map((p) => p.id),
  );
  const combinedDaily = combinedHistory.map((d) => ({
    day: d.day,
    priceCents: d.totalCents,
  }));
  const trackedCount = combinedHistory.at(-1)?.itemsCovered ?? 0;
  const { verdicts, platforms } = evaluateBuild(products, catalog);
  const totalCents = totalCentsOf(rows);
  const categoryOrder = new Map(categories.map((c) => [c.id, c.sortOrder]));
  const sorted = [...rows].sort(
    (a, b) =>
      (categoryOrder.get(a.product.categoryId) ?? 99) -
      (categoryOrder.get(b.product.categoryId) ?? 99),
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
      <header className="mb-8">
        <span className="label-spaced text-gold">Parts list</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          Sim racing rig
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
          This URL is permanent — derived from the parts themselves, not a
          saved record. Same parts, same link — always.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="font-display text-2xl font-semibold">
            {formatPrice(totalCents)}
          </span>
          <span className="text-sm text-muted-foreground">MSRP estimate</span>
          <span className="flex items-center gap-2">
            {platforms.map((platform: Platform) => (
              <span
                key={platform}
                className="rounded-sm border border-gold/60 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-gold"
              >
                {PLATFORM_LABELS[platform]}
              </span>
            ))}
          </span>
        </div>
      </header>

      <div className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
        {sorted.map(({ product: p, quantity }) => (
          <div key={p.id} className="flex items-center gap-4 px-5 py-3">
            <ProductThumb
              imageUrl={p.imageUrl}
              categoryId={p.categoryId}
              name={p.name}
            />
            <div className="min-w-0 flex-1">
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
            <div className="shrink-0 text-right">
              <span className="text-sm font-medium">
                {formatPrice(
                  p.msrpCents === null ? null : p.msrpCents * quantity,
                )}
              </span>
              {quantity > 1 && (
                <p className="text-xs text-muted-foreground">
                  {quantity} × {formatPrice(p.msrpCents)}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {missingCount > 0 && (
        <p className="mt-3 text-xs text-muted-foreground/70">
          ({missingCount} item{missingCount === 1 ? "" : "s"} in this list{" "}
          {missingCount === 1 ? "is" : "are"} no longer in the catalog)
        </p>
      )}

      {combinedDaily.length >= 2 && (
        <section className="mt-10">
          <h2 className="label-spaced text-gold">Price history</h2>
          <div className="mt-3">
            <PriceHistoryChart
              points={combinedDaily}
              caption={
                trackedCount < products.length
                  ? `List total, best price per day — tracking ${trackedCount} of ${products.length} parts.`
                  : "List total, best price per day (vendor offers, falling back to MSRP)."
              }
            />
          </div>
        </section>
      )}

      {verdicts.length > 0 && (
        <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
          {verdicts.map((v, i) => (
            <li key={i}>
              {v.level === "incompatible" ? "⛔" : v.level === "warning" ? "⚠️" : "ℹ️"}{" "}
              <VerdictMessage verdict={v} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={`/contact?source=configurator&list=${code}`}
          className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
        >
          Get this built
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link
          href={`/builder?list=${code}`}
          className="inline-flex h-12 items-center gap-2 rounded-sm border border-border px-8 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
        >
          <Pencil className="size-4" />
          Open in builder
        </Link>
      </div>

      <p className="mt-6 text-xs text-muted-foreground/70">
        Prices are manufacturer MSRPs for planning. TrophySim sources, installs,
        and calibrates — installation quoted separately.
      </p>
    </main>
  );
}
