import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { recordPricePoint } from "./price-history";

/**
 * Vendor price-feed adapters for the nightly sync. Each adapter pulls
 * sanctioned price data (affiliate network feeds — Awin/CJ/ShareASale/
 * Impact — or retailer APIs like Amazon PA-API) and returns updates keyed
 * by product slug. Scraping vendor pages is deliberately not supported.
 *
 * Adapters slot in here as affiliate program signups land. Until then the
 * registry is empty and the cron job only snapshots current known prices.
 */
export type FeedPriceUpdate = {
  productSlug: string;
  vendor: string;
  priceCents: number;
  inStock: boolean;
  /** Offer URL (affiliate-tagged). Updates the stored offer URL when set. */
  url?: string;
};

export type VendorFeedAdapter = {
  name: string;
  /** Skip the adapter cleanly when its credentials are missing. */
  enabled: () => boolean;
  fetchPrices: () => Promise<FeedPriceUpdate[]>;
};

const FEED_ADAPTERS: VendorFeedAdapter[] = [
  // e.g. awinAdapter, amazonPaApiAdapter — added once programs are approved.
];

/** Apply feed updates to the offers table and record history points. */
export async function runFeedAdapters(): Promise<{
  adapters: number;
  updated: number;
}> {
  let updated = 0;
  const active = FEED_ADAPTERS.filter((a) => a.enabled());

  for (const adapter of active) {
    let updates: FeedPriceUpdate[];
    try {
      updates = await adapter.fetchPrices();
    } catch (err) {
      console.error(`[price-feeds] ${adapter.name} failed:`, err);
      continue;
    }
    for (const update of updates) {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.slug, update.productSlug),
      });
      if (!product) continue;
      const existing = await db.query.offers.findFirst({
        where: eq(schema.offers.productId, product.id),
      });
      const offer = existing?.vendor === update.vendor ? existing : undefined;
      if (offer) {
        await db
          .update(schema.offers)
          .set({
            priceCents: update.priceCents,
            inStock: update.inStock,
            ...(update.url ? { url: update.url } : {}),
            lastCheckedAt: new Date(),
          })
          .where(eq(schema.offers.id, offer.id));
      }
      await recordPricePoint({
        productId: product.id,
        vendor: update.vendor,
        priceCents: update.priceCents,
        inStock: update.inStock,
      });
      updated++;
    }
  }
  return { adapters: active.length, updated };
}
