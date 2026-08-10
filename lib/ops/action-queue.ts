import "server-only";
import { and, count, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/**
 * The founder work queue.
 *
 * Every one of these decisions currently lives in TODO.md, which the
 * non-technical founders will never open. Surfacing them as counts with a
 * deep link is the difference between "the admin has a moderation queue"
 * and "someone actually clears it".
 *
 * Each item is a single aggregate query — never fetch rows to count them.
 */

export type QueueItem = {
  key: string;
  label: string;
  /** Why this matters, in one line, for a founder who didn't build the site. */
  why: string;
  count: number;
  href: string;
  /** urgent = money or legal exposure; review = needs a decision; info = FYI. */
  tone: "urgent" | "review" | "info";
};

/**
 * Every spec key the compatibility engine reads. Regenerate with:
 *   grep -oE 'spec<[^>]+>\([a-zA-Z]+, "[a-zA-Z]+"\)' lib/configurator/rules.ts
 *
 * Coverage is checked against the INTERSECTION of this set and each
 * category's own `specFields` — hand-maintaining a per-category map drifts
 * (an earlier version checked `mountPattern` on cockpits, which define
 * `wheelbaseMount` instead, and reported every cockpit as broken).
 */
const RULES_ENGINE_SPEC_KEYS = new Set([
  "ecosystem",
  "kind",
  "fromEcosystem",
  "toEcosystem",
  "forEcosystem",
  "adapterType",
  "psReady",
  "psLicensed",
  "xboxReady",
  "xboxLicensed",
  "integratedWheel",
  "includedWheel",
  "includedPedals",
  "construction",
  "wheelbaseMount",
  "mountPattern",
  "torqueNm",
  "torqueRatingNm",
  "tripleReady",
  "maxScreens",
  "monitorMountIncluded",
  "seatIncluded",
  "motionType",
  "hapticType",
  "ampIncluded",
  "connection",
]);

export async function getActionQueue(): Promise<QueueItem[]> {
  const [
    drafts,
    missingImages,
    noOffers,
    openReports,
    unpricedActive,
    newLeads,
    liveAlerts,
  ] = await Promise.all([
    db
      .select({ n: count() })
      .from(schema.products)
      .where(eq(schema.products.status, "draft")),
    db
      .select({ n: count() })
      .from(schema.products)
      .where(
        and(
          eq(schema.products.status, "active"),
          isNull(schema.products.imageUrl),
        ),
      ),
    // Active products with no vendor offer at all — every price is MSRP.
    db
      .select({ n: count() })
      .from(schema.products)
      .where(
        and(
          eq(schema.products.status, "active"),
          sql`not exists (select 1 from ${schema.offers} o where o.product_id = ${schema.products.id})`,
        ),
      ),
    // Reports are DELETED on dismiss (see dismissReport in app/admin/actions.ts),
    // so every surviving row is an open report — no resolved flag to filter on.
    db.select({ n: count() }).from(schema.reports),
    db
      .select({ n: count() })
      .from(schema.products)
      .where(
        and(
          eq(schema.products.status, "active"),
          isNull(schema.products.msrpCents),
        ),
      ),
    db
      .select({ n: count() })
      .from(schema.leads)
      .where(eq(schema.leads.status, "new")),
    db
      .select({ n: count() })
      .from(schema.priceAlerts)
      .where(isNull(schema.priceAlerts.triggeredAt)),
  ]);

  const items: QueueItem[] = [
    {
      key: "leads",
      label: "New leads",
      why: "Unworked contact-form submissions. Every one is a quote request.",
      count: newLeads[0]?.n ?? 0,
      href: "/admin#leads",
      tone: "urgent",
    },
    {
      key: "reports",
      label: "Flagged content",
      why: "User-reported builds, comments, or reviews awaiting moderation.",
      count: openReports[0]?.n ?? 0,
      href: "/admin/reports",
      tone: "urgent",
    },
    {
      key: "drafts",
      label: "Draft products",
      why: "Imported but unverified — invisible to visitors until reviewed and activated.",
      count: drafts[0]?.n ?? 0,
      href: "/admin/catalog?status=draft",
      tone: "review",
    },
    {
      key: "no-offers",
      label: "Active products with no vendor offer",
      why: "Priced at MSRP only. Affiliate programs are what turn these into revenue.",
      count: noOffers[0]?.n ?? 0,
      href: "/admin/affiliates",
      tone: "review",
    },
    {
      key: "missing-images",
      label: "Active products missing an image",
      why: "Renders as a category icon — hurts conversion and looks unfinished.",
      count: missingImages[0]?.n ?? 0,
      href: "/admin/catalog?missingImage=1",
      tone: "review",
    },
    {
      key: "unpriced",
      label: "Active products with no price",
      why: "Shows no price anywhere and can't be totalled in a build.",
      count: unpricedActive[0]?.n ?? 0,
      href: "/admin/catalog",
      tone: "review",
    },
    {
      key: "alerts",
      label: "Armed price watches",
      why: "Each can send a commercial email — the footer still needs a CAN-SPAM postal address.",
      count: liveAlerts[0]?.n ?? 0,
      href: "/admin#alerts",
      tone: liveAlerts[0]?.n ? "urgent" : "info",
    },
  ];

  return items.filter((i) => i.count > 0);
}

export type SpecCoverage = {
  categoryId: string;
  categoryName: string;
  total: number;
  /** Products missing at least one load-bearing spec key, EXCLUDING keys
   *  already confirmed unpublished by the manufacturer. */
  incomplete: number;
  missingKeys: string[];
  /** Products whose only gaps are confirmed-unpublished keys — researched,
   *  permanent, and not worth nagging about. */
  unavailableOnly: number;
};

/**
 * Spec completeness for the keys the compatibility engine actually reads.
 * A wheel with no `shape` doesn't just look thin in the table — it silently
 * degrades the rules engine, which is the product's main differentiator.
 */
export async function getSpecCoverage(): Promise<SpecCoverage[]> {
  const [categories, rows] = await Promise.all([
    db
      .select({
        id: schema.categories.id,
        name: schema.categories.name,
        specFields: schema.categories.specFields,
      })
      .from(schema.categories),
    db
      .select({
        categoryId: schema.products.categoryId,
        specs: schema.products.specs,
        specsUnavailable: schema.products.specsUnavailable,
      })
      .from(schema.products)
      .where(eq(schema.products.status, "active")),
  ]);

  // Only check keys this category actually defines AND the engine reads.
  const checkedKeys = new Map<string, string[]>();
  const names = new Map<string, string>();
  for (const c of categories) {
    names.set(c.id, c.name);
    const defined = (c.specFields ?? []).map((f) => f.key);
    checkedKeys.set(
      c.id,
      defined.filter((k) => RULES_ENGINE_SPEC_KEYS.has(k)),
    );
  }

  const byCategory = new Map<string, SpecCoverage>();
  for (const row of rows) {
    const keys = checkedKeys.get(row.categoryId);
    if (!keys || keys.length === 0) continue;
    let entry = byCategory.get(row.categoryId);
    if (!entry) {
      entry = {
        categoryId: row.categoryId,
        categoryName: names.get(row.categoryId) ?? row.categoryId,
        total: 0,
        incomplete: 0,
        missingKeys: [],
        unavailableOnly: 0,
      };
      byCategory.set(row.categoryId, entry);
    }
    entry.total++;
    const specs = (row.specs ?? {}) as Record<string, unknown>;
    const unavailable = new Set(row.specsUnavailable ?? []);
    const missing = keys.filter(
      (k) => specs[k] === undefined || specs[k] === null || specs[k] === "",
    );
    // A key confirmed unpublished by the manufacturer is a resolved state,
    // not an outstanding task — the engine still sees it as absent (and
    // keeps any fallback reasoning), we just stop asking someone to fix it.
    const actionable = missing.filter((k) => !unavailable.has(k));
    if (actionable.length > 0) {
      entry.incomplete++;
      for (const k of actionable) {
        if (!entry.missingKeys.includes(k)) entry.missingKeys.push(k);
      }
    } else if (missing.length > 0) {
      entry.unavailableOnly++;
    }
  }

  return [...byCategory.values()]
    .filter((c) => c.incomplete > 0 || c.unavailableOnly > 0)
    .sort((a, b) => b.incomplete - a.incomplete);
}

export type CatalogStats = {
  active: number;
  draft: number;
  brands: number;
  categories: number;
  offers: number;
  pricePoints: number;
  publishedBuilds: number;
  comments: number;
  reviews: number;
  users: number;
};

export async function getCatalogStats(): Promise<CatalogStats> {
  const [
    active,
    draft,
    brands,
    categories,
    offers,
    pricePoints,
    publishedBuilds,
    comments,
    reviews,
    users,
  ] = await Promise.all([
    db
      .select({ n: count() })
      .from(schema.products)
      .where(eq(schema.products.status, "active")),
    db
      .select({ n: count() })
      .from(schema.products)
      .where(eq(schema.products.status, "draft")),
    db.select({ n: count() }).from(schema.brands),
    db.select({ n: count() }).from(schema.categories),
    db.select({ n: count() }).from(schema.offers),
    db.select({ n: count() }).from(schema.pricePoints),
    db
      .select({ n: count() })
      .from(schema.builds)
      .where(isNotNull(schema.builds.publishedAt)),
    db.select({ n: count() }).from(schema.comments),
    db.select({ n: count() }).from(schema.reviews),
    db.select({ n: count() }).from(schema.user),
  ]);

  return {
    active: active[0]?.n ?? 0,
    draft: draft[0]?.n ?? 0,
    brands: brands[0]?.n ?? 0,
    categories: categories[0]?.n ?? 0,
    offers: offers[0]?.n ?? 0,
    pricePoints: pricePoints[0]?.n ?? 0,
    publishedBuilds: publishedBuilds[0]?.n ?? 0,
    comments: comments[0]?.n ?? 0,
    reviews: reviews[0]?.n ?? 0,
    users: users[0]?.n ?? 0,
  };
}
