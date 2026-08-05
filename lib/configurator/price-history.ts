import { and, asc, eq, gte, inArray, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { Resend } from "resend";
import { db, schema } from "@/lib/db";
import type { PricePoint } from "@/lib/db/schema";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/seo";
import { renderEmail } from "@/lib/email";
import { reportError } from "@/lib/error-tracking";
import { formatPrice } from "./format";

/** The vendor label used for manufacturer-list-price snapshots. */
export const MSRP_VENDOR = "MSRP";

/** Record a single point (called when an admin adds/edits an offer). */
export async function recordPricePoint(input: {
  productId: string;
  vendor: string;
  priceCents: number;
  inStock?: boolean;
}) {
  await db.insert(schema.pricePoints).values({
    id: `pp_${nanoid()}`,
    productId: input.productId,
    vendor: input.vendor,
    priceCents: input.priceCents,
    inStock: input.inStock ?? true,
  });
}

/**
 * Daily snapshot for the cron job: one point per (product, vendor) per UTC
 * day — every current offer, plus an MSRP point for every active product so
 * charts have a continuous series even before vendor offers exist.
 */
export async function snapshotAllPrices(): Promise<{ recorded: number }> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [todaysPoints, products, offers] = await Promise.all([
    db.query.pricePoints.findMany({
      where: gte(schema.pricePoints.capturedAt, startOfDay),
      columns: { productId: true, vendor: true },
    }),
    db.query.products.findMany({
      where: eq(schema.products.status, "active"),
      columns: { id: true, msrpCents: true },
    }),
    db.query.offers.findMany(),
  ]);

  const seen = new Set(todaysPoints.map((p) => `${p.productId}:${p.vendor}`));
  const activeIds = new Set(products.map((p) => p.id));
  const rows: (typeof schema.pricePoints.$inferInsert)[] = [];

  for (const offer of offers) {
    if (!activeIds.has(offer.productId)) continue;
    const key = `${offer.productId}:${offer.vendor}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      id: `pp_${nanoid()}`,
      productId: offer.productId,
      vendor: offer.vendor,
      priceCents: offer.priceCents,
      inStock: offer.inStock,
    });
  }
  for (const product of products) {
    if (product.msrpCents === null) continue;
    const key = `${product.id}:${MSRP_VENDOR}`;
    if (seen.has(key)) continue;
    rows.push({
      id: `pp_${nanoid()}`,
      productId: product.id,
      vendor: MSRP_VENDOR,
      priceCents: product.msrpCents,
    });
  }

  if (rows.length > 0) await db.insert(schema.pricePoints).values(rows);
  return { recorded: rows.length };
}

export async function getPriceHistory(
  productId: string,
  days = 90,
): Promise<PricePoint[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return db.query.pricePoints.findMany({
    where: and(
      eq(schema.pricePoints.productId, productId),
      gte(schema.pricePoints.capturedAt, since),
    ),
    orderBy: asc(schema.pricePoints.capturedAt),
  });
}

/**
 * Batched per-product daily series (one query for many products) — the
 * watchlist renders a chart per row and would otherwise fan out an
 * unbounded number of queries against a max:5 pool.
 */
export async function getDailyBestForProducts(
  productIds: string[],
  days = 90,
): Promise<Map<string, DailyPrice[]>> {
  const ids = [...new Set(productIds)];
  const out = new Map<string, DailyPrice[]>();
  if (ids.length === 0) return out;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const points = await db.query.pricePoints.findMany({
    where: and(
      inArray(schema.pricePoints.productId, ids),
      gte(schema.pricePoints.capturedAt, since),
    ),
    orderBy: asc(schema.pricePoints.capturedAt),
  });
  const grouped = new Map<string, PricePoint[]>();
  for (const point of points) {
    const list = grouped.get(point.productId);
    if (list) list.push(point);
    else grouped.set(point.productId, [point]);
  }
  for (const id of ids) out.set(id, toDailyBest(grouped.get(id) ?? []));
  return out;
}

export type DailyPrice = { day: string; priceCents: number };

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
 * For each UTC day, a product's price is its best (lowest in-stock) point
 * that day, carrying the last known price forward across gap days; a
 * product's series starts at its first recorded point. `totalCents` sums the
 * covered products; `itemsCovered` counts how many of the ids had data as of
 * that day. Days are walked from the first to the last observed point, and
 * only days with itemsCovered > 0 are emitted. One batched query; grouping
 * happens in JS. Most of the catalog only has points from Aug 2026 on, so
 * short series are expected.
 */
export async function getCombinedPriceHistory(
  productIds: string[],
  days = 90,
): Promise<CombinedDailyPrice[]> {
  const ids = [...new Set(productIds)];
  if (ids.length === 0) return [];
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const points = await db.query.pricePoints.findMany({
    where: and(
      inArray(schema.pricePoints.productId, ids),
      gte(schema.pricePoints.capturedAt, since),
    ),
    orderBy: asc(schema.pricePoints.capturedAt),
    columns: {
      productId: true,
      priceCents: true,
      inStock: true,
      capturedAt: true,
    },
  });

  // productId -> (day -> best in-stock price that day)
  const perProduct = new Map<string, Map<string, number>>();
  const observedDays = new Set<string>();
  for (const point of points) {
    if (!point.inStock) continue;
    const day = point.capturedAt.toISOString().slice(0, 10);
    observedDays.add(day);
    let byDay = perProduct.get(point.productId);
    if (!byDay) {
      byDay = new Map();
      perProduct.set(point.productId, byDay);
    }
    const existing = byDay.get(day);
    if (existing === undefined || point.priceCents < existing) {
      byDay.set(day, point.priceCents);
    }
  }

  const sortedDays = [...observedDays].sort();
  if (sortedDays.length === 0) return [];
  const first = Date.parse(`${sortedDays[0]}T00:00:00Z`);
  const last = Date.parse(`${sortedDays[sortedDays.length - 1]}T00:00:00Z`);

  // Only days where EVERY trackable product has a price are emitted. A day
  // with partial coverage would sum fewer parts and render as a fake price
  // jump the moment a late-tracked product joins. Products with no history
  // at all are excluded from the total entirely — callers disclose that by
  // comparing itemsCovered against their own part count.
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

/* ------------------------------------------------------------------ */
/* Alerts                                                             */
/* ------------------------------------------------------------------ */

export async function createPriceAlert(input: {
  productId: string;
  email: string;
  thresholdCents: number;
}): Promise<void> {
  // Exactly one alert per email+product — INCLUDING already-triggered ones,
  // which are re-armed here. Matching only untriggered rows would leave the
  // spent row on the watchlist and insert a duplicate beside it.
  const existing = await db.query.priceAlerts.findFirst({
    where: and(
      eq(schema.priceAlerts.productId, input.productId),
      eq(schema.priceAlerts.email, input.email),
    ),
  });
  if (existing) {
    await db
      .update(schema.priceAlerts)
      .set({ thresholdCents: input.thresholdCents, triggeredAt: null })
      .where(eq(schema.priceAlerts.id, existing.id));
    return;
  }
  await db.insert(schema.priceAlerts).values({
    id: `alert_${nanoid()}`,
    productId: input.productId,
    email: input.email,
    thresholdCents: input.thresholdCents,
    token: nanoid(24),
  });
}

export async function deletePriceAlertByToken(token: string): Promise<boolean> {
  const rows = await db
    .delete(schema.priceAlerts)
    .where(eq(schema.priceAlerts.token, token))
    .returning({ id: schema.priceAlerts.id });
  return rows.length > 0;
}

/**
 * Fire alerts whose threshold is met by the current best price. Called by
 * the cron job after snapshotting. Without RESEND_API_KEY, alerts are left
 * untriggered (they'll retry next run once email works).
 */
export async function checkPriceAlerts(): Promise<{ sent: number }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: 0 };

  const alerts = await db.query.priceAlerts.findMany({
    where: isNull(schema.priceAlerts.triggeredAt),
  });
  if (alerts.length === 0) return { sent: 0 };

  const resend = new Resend(apiKey);
  const fromAddress = `${site.name} <noreply@${site.domains.sending}>`;
  let sent = 0;

  for (const alert of alerts) {
    const [product, offers] = await Promise.all([
      db.query.products.findFirst({
        where: eq(schema.products.id, alert.productId),
      }),
      db.query.offers.findMany({
        where: eq(schema.offers.productId, alert.productId),
      }),
    ]);
    if (!product || product.status !== "active") continue;

    const inStock = offers.filter((o) => o.inStock);
    const best = inStock.sort((a, b) => a.priceCents - b.priceCents)[0];
    const currentCents = best?.priceCents ?? product.msrpCents;
    // STRICTLY below — the UI promises "when it drops below $X", and firing
    // at equality would email everyone who kept a default target.
    if (currentCents === null || currentCents >= alert.thresholdCents) continue;

    const productUrl = `${siteUrl}/parts/${product.categoryId}/${product.slug}`;
    const unsubscribeUrl = `${siteUrl}/api/alerts/unsubscribe?token=${alert.token}`;
    try {
      const { html, text } = renderEmail({
        preheader: `${product.name} is now ${formatPrice(currentCents)}`,
        heading: `Price drop: ${product.name}`,
        intro: ["A part you're watching just hit your target price."],
        rows: [
          [
            "Current price",
            `${formatPrice(currentCents)}${best ? ` at ${best.vendor}` : " (MSRP)"}`,
          ],
          ["Your target", formatPrice(alert.thresholdCents)],
        ],
        cta: { label: "View the part", url: productUrl },
        footerNote: "Stop watching this product:",
        footerLink: { label: "unsubscribe", url: unsubscribeUrl },
      });
      await resend.emails.send({
        from: fromAddress,
        to: alert.email,
        subject: `Price drop: ${product.name} is now ${formatPrice(currentCents)}`,
        html,
        text,
        // RFC 8058 one-click unsubscribe — required by Gmail/Yahoo bulk-sender
        // rules; the route accepts both GET (footer link) and POST (one-click).
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      await db
        .update(schema.priceAlerts)
        .set({ triggeredAt: new Date() })
        .where(eq(schema.priceAlerts.id, alert.id));
      sent++;
    } catch (err) {
      // Per-alert failure: keep going so one bad address can't stop the run.
      await reportError(err, {
        scope: "price-alerts",
        action: "send",
        extra: { productSlug: product.slug, alertId: alert.id },
      });
    }
  }
  return { sent };
}
