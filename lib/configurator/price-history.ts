/**
 * Price history — ARCHIVE EDITION. Read-only, answered from the frozen
 * snapshot (best in-stock price per UTC day, per product). Every N-day
 * window is anchored at the snapshot date (Nov 30, 2026), not "now", so the
 * charts stay frozen exactly as they looked when TrophySim closed.
 *
 * The write paths (recordPricePoint, the nightly snapshot cron, price-drop
 * alerts) were removed with the features that used them.
 */
import type { PricePoint } from "@/lib/db/schema";
import { dailySeries, windowStartDay } from "@/lib/archive/snapshot";

/** The vendor label used for manufacturer-list-price snapshots. */
export const MSRP_VENDOR = "MSRP";

/**
 * Raw-point view of a product's history, synthesized as one in-stock point
 * per day at noon UTC (the snapshot only keeps the daily best, which is all
 * the charts ever rendered). Feed it to toDailyBest() as before.
 */
export async function getPriceHistory(
  productId: string,
  days = 90,
): Promise<PricePoint[]> {
  return dailySeries(productId, windowStartDay(days)).map((d) => ({
    id: `pp_${productId}_${d.day}`,
    productId,
    vendor: MSRP_VENDOR,
    priceCents: d.priceCents,
    inStock: true,
    capturedAt: new Date(`${d.day}T12:00:00Z`),
  }));
}

export type DailyPrice = { day: string; priceCents: number };

/** Batched per-product daily series. */
export async function getDailyBestForProducts(
  productIds: string[],
  days = 90,
): Promise<Map<string, DailyPrice[]>> {
  const since = windowStartDay(days);
  return new Map(
    [...new Set(productIds)].map((id) => [id, dailySeries(id, since)]),
  );
}

/** Reduce raw points to one best (lowest in-stock) price per UTC day. */
export function toDailyBest(points: PricePoint[]): DailyPrice[] {
  const byDay = new Map<string, number>();
  for (const point of points) {
    if (!point.inStock) continue;
    const day = point.capturedAt.toISOString().slice(0, 10);
    const existing = byDay.get(day);
    if (existing === undefined || point.priceCents < existing) {
      byDay.set(day, point.priceCents);
    }
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, priceCents]) => ({ day, priceCents }));
}

export type CombinedDailyPrice = {
  day: string;
  totalCents: number;
  itemsCovered: number;
};

/**
 * Combined best-price series for a whole parts list (PCPP-style build total).
 * For each UTC day, a product's price is its best point that day, carrying
 * the last known price forward across gap days; a product's series starts at
 * its first recorded point. Only days where EVERY trackable product has a
 * price are emitted (a partial day would render as a fake price jump).
 * Products with no history at all are excluded — callers disclose that by
 * comparing itemsCovered against their own part count.
 */
export async function getCombinedPriceHistory(
  productIds: string[],
  days = 90,
): Promise<CombinedDailyPrice[]> {
  const ids = [...new Set(productIds)];
  if (ids.length === 0) return [];
  const since = windowStartDay(days);

  const perProduct = new Map<string, Map<string, number>>();
  const observedDays = new Set<string>();
  for (const id of ids) {
    const series = dailySeries(id, since);
    if (series.length === 0) continue;
    perProduct.set(id, new Map(series.map((d) => [d.day, d.priceCents])));
    for (const d of series) observedDays.add(d.day);
  }

  const sortedDays = [...observedDays].sort();
  if (sortedDays.length === 0) return [];
  const first = Date.parse(`${sortedDays[0]}T00:00:00Z`);
  const last = Date.parse(`${sortedDays[sortedDays.length - 1]}T00:00:00Z`);

  const trackable = ids.filter((id) => perProduct.has(id));
  if (trackable.length === 0) return [];

  const lastKnown = new Map<string, number>();
  const result: CombinedDailyPrice[] = [];
  for (let t = first; t <= last; t += 86_400_000) {
    const day = new Date(t).toISOString().slice(0, 10);
    let totalCents = 0;
    let itemsCovered = 0;
    for (const id of trackable) {
      const todays = perProduct.get(id)?.get(day);
      if (todays !== undefined) lastKnown.set(id, todays);
      const price = lastKnown.get(id);
      if (price === undefined) continue;
      totalCents += price;
      itemsCovered++;
    }
    if (itemsCovered === trackable.length) {
      result.push({ day, totalCents, itemsCovered });
    }
  }
  return result;
}
