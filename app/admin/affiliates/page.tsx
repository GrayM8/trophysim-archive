import { and, asc, count, desc, eq, ilike, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { PER_PAGE_OPTIONS } from "@/components/admin/catalog-params";
import {
  AffiliateTable,
  SeedBar,
  type AffiliateParams,
  type AffiliateRow,
  type AffiliateSort,
  type BrandOption,
} from "@/components/admin/affiliate-table";

/**
 * Affiliate program tracker.
 *
 * The point of this page is the catalog join: every program row carries the
 * revenue exposure of the brands it would monetize (active product count +
 * summed MSRP), aggregated in SQL — never by pulling products into JS — so
 * "Fanatec, 42 products, no program" sorts above a one-product boutique.
 */

export const dynamic = "force-dynamic";

/* ------------------------------------------------------------------ */
/* Params                                                             */
/* ------------------------------------------------------------------ */

// Mirrors the AffiliateSort union in the client table (a "use client"
// module's runtime exports can't be read from the server, so the list is
// declared here and type-checked against the shared union).
const SORTS = [
  "exposure",
  "products",
  "name",
  "status",
  "blocked",
  "due",
] as const satisfies readonly AffiliateSort[];

/** Descending is the useful default for the money columns, ascending elsewhere. */
const DESC_FIRST: readonly AffiliateSort[] = ["exposure", "products"];

/** Statuses that are done or dead — they drop out of the work queues. */
const CLOSED_STATUSES = ["live", "rejected", "no_program"];

/** How many queue rows to load; the queue itself previews 6 and expands. */
const QUEUE_LIMIT = 50;

/* ------------------------------------------------------------------ */
/* Exposure query                                                     */
/* ------------------------------------------------------------------ */

/**
 * Join condition: an ACTIVE product whose brand is listed in the program's
 * brandIds jsonb array. `@>` against `to_jsonb(brand_id)` is the containment
 * test for "array contains this scalar string".
 */
const brandJoin = sql`${schema.products.status} = 'active' and ${schema.affiliatePrograms.brandIds} @> to_jsonb(${schema.products.brandId})`;

const productCountSql = sql<number>`count(${schema.products.id})`;
const pricedCountSql = sql<number>`count(${schema.products.msrpCents})`;
const exposureSql = sql<number>`coalesce(sum(${schema.products.msrpCents}), 0)`;

type ProgramQuery = {
  q?: string;
  status?: string;
  blocked?: string;
  sort?: AffiliateSort;
  dir?: "asc" | "desc";
  page?: number;
  per?: number;
  /** Queue mode: drop live/rejected/no-program rows and skip pagination. */
  openOnly?: boolean;
  limit?: number;
};

function programFilters({ q, status, blocked, openOnly }: ProgramQuery): SQL | undefined {
  const filters: SQL[] = [];
  if (q) {
    const like = `%${q}%`;
    const match = or(
      ilike(schema.affiliatePrograms.name, like),
      ilike(schema.affiliatePrograms.network, like),
      ilike(schema.affiliatePrograms.owner, like),
    );
    if (match) filters.push(match);
  }
  if (status) filters.push(eq(schema.affiliatePrograms.status, status));
  if (blocked) filters.push(eq(schema.affiliatePrograms.blockedOn, blocked));
  if (openOnly) {
    filters.push(notInArray(schema.affiliatePrograms.status, CLOSED_STATUSES));
  }
  return filters.length ? and(...filters) : undefined;
}

function orderFor(sort: AffiliateSort, dir: "asc" | "desc"): SQL[] {
  const d = dir === "desc" ? sql`desc` : sql`asc`;
  switch (sort) {
    case "products":
      return [sql`${productCountSql} ${d}`, asc(schema.affiliatePrograms.name)];
    case "name":
      return [dir === "desc" ? desc(schema.affiliatePrograms.name) : asc(schema.affiliatePrograms.name)];
    case "status":
      return [
        dir === "desc" ? desc(schema.affiliatePrograms.status) : asc(schema.affiliatePrograms.status),
        asc(schema.affiliatePrograms.name),
      ];
    case "blocked":
      return [
        dir === "desc"
          ? desc(schema.affiliatePrograms.blockedOn)
          : asc(schema.affiliatePrograms.blockedOn),
        asc(schema.affiliatePrograms.name),
      ];
    case "due":
      return [
        dir === "desc"
          ? sql`${schema.affiliatePrograms.dueAt} desc nulls last`
          : sql`${schema.affiliatePrograms.dueAt} asc nulls last`,
        asc(schema.affiliatePrograms.name),
      ];
    default:
      return [sql`${exposureSql} ${d}`, asc(schema.affiliatePrograms.name)];
  }
}

function isoDay(value: Date | string | null): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

async function getPrograms(query: ProgramQuery): Promise<AffiliateRow[]> {
  const { sort = "exposure", dir = "desc", page = 1, per = 25, limit } = query;

  const rows = await db
    .select({
      program: schema.affiliatePrograms,
      productCount: productCountSql,
      pricedCount: pricedCountSql,
      msrpTotalCents: exposureSql,
    })
    .from(schema.affiliatePrograms)
    .leftJoin(schema.products, brandJoin)
    .where(programFilters(query))
    .groupBy(schema.affiliatePrograms.id)
    .orderBy(...orderFor(sort, dir))
    .limit(limit ?? per)
    .offset(limit ? 0 : (page - 1) * per);

  return rows.map(({ program, productCount, pricedCount, msrpTotalCents }) => ({
    id: program.id,
    name: program.name,
    kind: program.kind,
    network: program.network,
    brandIds: program.brandIds,
    status: program.status,
    blockedOn: program.blockedOn,
    owner: program.owner,
    nextAction: program.nextAction,
    dueAt: isoDay(program.dueAt),
    signupUrl: program.signupUrl,
    programUrl: program.programUrl,
    contactEmail: program.contactEmail,
    contactName: program.contactName,
    commissionNote: program.commissionNote,
    cookieDays: program.cookieDays,
    payoutNote: program.payoutNote,
    restrictions: program.restrictions,
    linkFormat: program.linkFormat,
    publisherId: program.publisherId,
    hasProductFeed: program.hasProductFeed,
    feedUrl: program.feedUrl,
    feedNote: program.feedNote,
    adapterImplemented: program.adapterImplemented,
    notes: program.notes,
    appliedAt: isoDay(program.appliedAt),
    approvedAt: isoDay(program.approvedAt),
    // Counts arrive as bigint/numeric from Postgres — coerce, don't trust.
    productCount: Number(productCount),
    pricedCount: Number(pricedCount),
    msrpTotalCents: Number(msrpTotalCents),
  }));
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default async function AdminAffiliatesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    blocked?: string;
    sort?: string;
    dir?: string;
    page?: string;
    per?: string;
  }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const status = sp.status ?? "";
  const blocked = sp.blocked === "agent" || sp.blocked === "human" ? sp.blocked : "";
  const sort = SORTS.includes(sp.sort as AffiliateSort)
    ? (sp.sort as AffiliateSort)
    : "exposure";
  const dir =
    sp.dir === "asc" || sp.dir === "desc"
      ? sp.dir
      : DESC_FIRST.includes(sort)
        ? "desc"
        : "asc";
  const per = PER_PAGE_OPTIONS.includes(Number(sp.per)) ? Number(sp.per) : 25;
  const requestedPage = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const filters = { q, status, blocked };

  const [first, totals, agentQueue, humanQueue, brandRows, summaryRows] =
    await Promise.all([
      getPrograms({ ...filters, sort, dir, page: requestedPage, per }),
      db
        .select({ value: count() })
        .from(schema.affiliatePrograms)
        .where(programFilters(filters)),
      getPrograms({ blocked: "agent", openOnly: true, limit: QUEUE_LIMIT }),
      getPrograms({ blocked: "human", openOnly: true, limit: QUEUE_LIMIT }),
      db
        .select({
          id: schema.brands.id,
          name: schema.brands.name,
          covered: sql<boolean>`exists (select 1 from ${schema.affiliatePrograms} p where p.brand_ids @> to_jsonb(${schema.brands.id}))`,
        })
        .from(schema.brands)
        .orderBy(asc(schema.brands.name)),
      // Headline: active catalog value with no LIVE program behind it.
      db
        .select({
          products: sql<number>`count(*)`,
          cents: sql<number>`coalesce(sum(${schema.products.msrpCents}), 0)`,
        })
        .from(schema.products)
        .where(
          sql`${schema.products.status} = 'active' and not exists (select 1 from ${schema.affiliatePrograms} p where p.status = 'live' and p.brand_ids @> to_jsonb(${schema.products.brandId}))`,
        ),
    ]);

  const total = totals[0]?.value ?? 0;

  // Clamp to the last page if a filter change stranded the page param.
  const maxPage = Math.max(1, Math.ceil(total / per));
  const page = Math.min(requestedPage, maxPage);
  const rows =
    page === requestedPage
      ? first
      : await getPrograms({ ...filters, sort, dir, page, per });

  const brands: BrandOption[] = brandRows.map((b) => ({ id: b.id, name: b.name }));
  const uncoveredBrandCount = brandRows.filter((b) => !b.covered).length;
  const unmonetizedProducts = Number(summaryRows[0]?.products ?? 0);
  const unmonetizedCents = Number(summaryRows[0]?.cents ?? 0);

  const params: AffiliateParams = { q, status, blocked, sort, dir, page, per };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Affiliate programs
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          {unmonetizedProducts.toLocaleString("en-US")} active products —{" "}
          <span className="font-medium text-foreground">
            {(unmonetizedCents / 100).toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            })}
          </span>{" "}
          of MSRP — have no live program behind them. {brands.length} catalog
          brands, {total} program {total === 1 ? "row" : "rows"}.
        </p>
        </div>
        <SeedBar uncoveredBrandCount={uncoveredBrandCount} />
      </div>

      <AffiliateTable
        rows={rows}
        total={total}
        params={params}
        brands={brands}
        agentQueue={agentQueue}
        humanQueue={humanQueue}
      />
    </div>
  );
}
