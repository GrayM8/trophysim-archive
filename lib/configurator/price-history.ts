import { and, asc, eq, gte, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { Resend } from "resend";
import { db, schema } from "@/lib/db";
import type { PricePoint } from "@/lib/db/schema";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/seo";
import { renderEmail } from "@/lib/email";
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

/* ------------------------------------------------------------------ */
/* Alerts                                                             */
/* ------------------------------------------------------------------ */

export async function createPriceAlert(input: {
  productId: string;
  email: string;
  thresholdCents: number;
}): Promise<void> {
  // One active alert per email+product: update the threshold if it exists.
  const existing = await db.query.priceAlerts.findFirst({
    where: and(
      eq(schema.priceAlerts.productId, input.productId),
      eq(schema.priceAlerts.email, input.email),
      isNull(schema.priceAlerts.triggeredAt),
    ),
  });
  if (existing) {
    await db
      .update(schema.priceAlerts)
      .set({ thresholdCents: input.thresholdCents })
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
    if (currentCents === null || currentCents > alert.thresholdCents) continue;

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
      });
      await db
        .update(schema.priceAlerts)
        .set({ triggeredAt: new Date() })
        .where(eq(schema.priceAlerts.id, alert.id));
      sent++;
    } catch (err) {
      console.error("[price-alerts] send failed:", err);
    }
  }
  return { sent };
}
