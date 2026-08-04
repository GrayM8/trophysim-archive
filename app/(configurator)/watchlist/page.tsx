import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Bell } from "lucide-react";
import { auth } from "@/lib/auth";
import { formatPrice } from "@/lib/configurator/format";
import { getPriceAlertsForEmail } from "@/lib/configurator/queries";
import { getPriceHistory, toDailyBest } from "@/lib/configurator/price-history";
import { PriceHistoryChart } from "@/components/configurator/price-history-chart";
import { ProductThumb } from "@/components/configurator/product-thumb";
import { RemoveWatchButton } from "@/components/configurator/watchlist-actions";

export const dynamic = "force-dynamic";

// Root layout template appends "| TrophySim".
export const metadata: Metadata = {
  title: "Watchlist",
  description: "Manage your price watches.",
  robots: { index: false, follow: true },
};

export default async function WatchlistPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
        <span className="label-spaced text-gold">Watchlist</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          Your price watches.
        </h1>
        <div className="mt-8 rounded-sm border border-border/70 bg-card p-8">
          <p className="text-muted-foreground">
            Sign in to see and manage every part you&rsquo;re watching in one
            place.
          </p>
          <Link
            href="/login?next=/watchlist"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Sign in
          </Link>
          <p className="mt-4 text-xs text-muted-foreground">
            Watching without an account? Every alert email includes a one-click
            unsubscribe link.
          </p>
        </div>
      </main>
    );
  }

  const rows = await getPriceAlertsForEmail(session.user.email);
  const dailyByProduct = new Map(
    await Promise.all(
      [...new Set(rows.map((r) => r.product.id))].map(
        async (id) => [id, toDailyBest(await getPriceHistory(id))] as const,
      ),
    ),
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
      <span className="label-spaced text-gold">Watchlist</span>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
        Your price watches.
      </h1>
      <p className="mt-3 text-muted-foreground">
        We check prices nightly and email {session.user.email} when a part
        drops below your target. Watches follow your account email — manage
        your account on the{" "}
        <Link
          href="/account"
          className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
        >
          Account
        </Link>{" "}
        page.
      </p>

      {rows.length === 0 ? (
        <div className="mt-8 rounded-sm border border-border/70 bg-card p-8">
          <p className="text-muted-foreground">
            Nothing watched yet. Open any part and hit{" "}
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Bell className="size-3.5 text-gold" />
              Watch price
            </span>{" "}
            to get alerted when it drops.
          </p>
          <Link
            href="/parts"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-sm border border-border px-5 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
          >
            Browse all parts
          </Link>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
          {rows.map(({ alert, product }) => {
            const current =
              product.bestOffer?.priceCents ?? product.msrpCents ?? null;
            const below = current !== null && current < alert.thresholdCents;
            const daily = dailyByProduct.get(product.id) ?? [];
            return (
              <div key={alert.id} className="px-4 py-4 md:px-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <ProductThumb
                    imageUrl={product.imageUrl}
                    categoryId={product.categoryId}
                    name={product.name}
                    size={44}
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/parts/${product.categoryId}/${product.slug}`}
                      className="block truncate text-sm font-medium hover:text-gold"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {product.brand.name} · {product.category.singular}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p
                      className={
                        below ? "font-medium text-gold" : "text-foreground/90"
                      }
                    >
                      {current !== null ? formatPrice(current) : "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      target {formatPrice(alert.thresholdCents)}
                    </p>
                  </div>
                  <span
                    className={`rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                      alert.triggeredAt
                        ? "border-gold/50 text-gold"
                        : below
                          ? "border-gold/50 text-gold"
                          : "border-border text-muted-foreground"
                    }`}
                  >
                    {alert.triggeredAt ? "Triggered" : below ? "Below target" : "Watching"}
                  </span>
                  <RemoveWatchButton alertId={alert.id} />
                </div>
                <div className="mt-3">
                  <PriceHistoryChart
                    points={daily}
                    markerCents={alert.thresholdCents}
                    caption="Best price per day — the dashed line is your target."
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rows.length > 0 && (
        <Link
          href="/parts"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-sm border border-gold/50 px-5 text-sm font-semibold uppercase tracking-[0.12em] text-gold transition-colors hover:bg-gold hover:text-white"
        >
          <Bell className="size-4" />
          Watch more parts
        </Link>
      )}
    </main>
  );
}
