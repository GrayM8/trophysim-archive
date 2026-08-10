import "server-only";
import { reportError } from "@/lib/error-tracking";

/**
 * Vendor usage + billing for the admin dashboard.
 *
 * The rule this module exists to enforce (Gray's, after pushing back on a
 * dashboard full of plausible-looking estimates): show real numbers or show
 * nothing. Two provenances, never blended:
 *
 *  - **Vercel** figures come straight off the billing API. They are the
 *    vendor's own accounting — `effectiveCost` (what the usage is worth) and
 *    `billedCost` (what we actually pay after plan allowances). We do no
 *    arithmetic on them beyond a fallback sum when the API omits totals.
 *  - **Neon** publishes no per-project dollar figure, only measured
 *    consumption counters. The dollars here are OURS: measured consumption ×
 *    published list rates. The counters are real; the money is arithmetic.
 *    Both travel separately in the payload so the UI can label them honestly.
 *
 * Missing credentials produce an `unavailable` result with a reason — never a
 * guess, never a throw. A confidently wrong cost figure on a dashboard is
 * worse than an empty one.
 */

/* ------------------------------------------------------------------ */
/* Config                                                             */
/* ------------------------------------------------------------------ */

/** Vendor APIs get hit at most once per window, per deployment. */
const REVALIDATE_SECONDS = 900;

const TIMEOUT_MS = 10_000;

/**
 * Neon reports bytes; its console and price list talk in binary GB (GiB).
 * Match the console so our figure reconciles with what an admin reads there.
 */
const BYTES_PER_GB = 1024 ** 3;

/**
 * Neon Launch published list rates, USD. These are OUR copy of a public price
 * list, not something the API tells us — if Neon repricing goes unnoticed the
 * computed dollars drift, so they are surfaced in the payload and rendered
 * next to the numbers they produced.
 */
export const NEON_RATES = {
  computePerCuHour: 0.106,
  storagePerGbMonth: 0.35,
  egressIncludedGb: 500,
  egressPerGbOverage: 0.1,
} as const;

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

export type UsageUnavailable = {
  ok: false;
  /** `not-configured` is a setup gap, not a fault — the panel says so plainly. */
  kind: "not-configured" | "error";
  reason: string;
};

export type VercelServiceLine = {
  name: string;
  /** Vendor-reported quantity, denominated in `pricingUnit`. */
  pricingQuantity: number;
  pricingUnit: string;
  /** What the usage is worth. */
  effectiveCost: number;
  /** What we are actually charged, after plan allowances. */
  billedCost: number;
};

export type VercelUsage = {
  ok: true;
  /** Every number below is Vercel's own accounting. */
  provenance: "vendor-reported";
  period: { from: string; to: string };
  /** ISO-4217 code the vendor priced in. */
  currency: string;
  chargeCount: number;
  /** Cost-descending, zero-cost lines included — the UI decides what to hide. */
  services: VercelServiceLine[];
  totals: {
    effectiveCost: number;
    billedCost: number;
    /** Where the totals came from, so the UI never overstates their authority. */
    source: "vendor" | "summed-line-items";
  };
};

export type VercelUsageResult = VercelUsage | UsageUnavailable;

export type NeonUsageLine = {
  name: string;
  /** The measured counter in `unit`. This half is real. */
  quantity: number;
  unit: string;
  /** Computed at list rates. Not an invoice. */
  cost: number;
  /** The arithmetic in plain English, so the number can be checked by hand. */
  basis: string;
};

export type NeonUsage = {
  ok: true;
  provenance: "computed-at-list-rates";
  projectId: string;
  /** Neon's own consumption window; null when the API omits it. */
  period: { from: string | null; to: string | null };
  /** Raw vendor counters, untouched except for unit conversion. */
  measured: {
    computeTimeSeconds: number;
    computeCuHours: number;
    storageBytes: number;
    storageGb: number;
    dataTransferBytes: number;
    dataTransferGb: number;
  };
  rates: typeof NEON_RATES;
  lines: NeonUsageLine[];
  /** Sum of `lines`. Our estimate at list rates — never call it a bill. */
  computedTotal: number;
};

export type NeonUsageResult = NeonUsage | UsageUnavailable;

export type UsageRange = { from: string; to: string };

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function unavailable(
  kind: UsageUnavailable["kind"],
  reason: string,
): UsageUnavailable {
  return { ok: false, kind, reason };
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function isoOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Guard `Intl` against a malformed vendor code — it throws on those. */
function currencyCode(value: unknown): string {
  return typeof value === "string" && /^[A-Za-z]{3}$/.test(value)
    ? value.toUpperCase()
    : "USD";
}

/**
 * Quantize the range end to the revalidate window. A live `Date.now()` would
 * make the request URL unique per render, so the fetch cache would never hit
 * and every dashboard load would bill a vendor API call.
 */
function windowEnd(now: number): Date {
  const ms = REVALIDATE_SECONDS * 1000;
  return new Date(Math.floor(now / ms) * ms);
}

/** Month-to-date in UTC — the window both vendors bill on. */
export function monthToDateRange(now: number = Date.now()): UsageRange {
  const end = windowEnd(now);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  return { from: start.toISOString(), to: end.toISOString() };
}

type JsonResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; body: string };

async function getJson(url: string, token: string): Promise<JsonResult> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    // Cached despite the Authorization header and the admin route's
    // force-dynamic: Next's automatic no-cache for authorized requests only
    // applies when the call sets no cache config at all, and an explicit
    // revalidate opts back in (see next/dist/server/lib/patch-fetch.js).
    // Non-200s are never written to the cache, so failures retry promptly.
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return { ok: false, status: res.status, body: body.slice(0, 300) };
  }
  return { ok: true, data: await res.json() };
}

/** Timeouts are the common failure here and deserve their own wording. */
function reachFailureReason(vendor: string, error: unknown): string {
  const timedOut = error instanceof Error && error.name === "TimeoutError";
  return timedOut
    ? `The ${vendor} API did not respond within ${TIMEOUT_MS / 1000}s.`
    : `Could not reach the ${vendor} API.`;
}

/* ------------------------------------------------------------------ */
/* Vercel                                                             */
/* ------------------------------------------------------------------ */

/**
 * Vendor-reported charges for `range` (default: month to date, UTC).
 * Requires `OPS_VERCEL_TOKEN` and `OPS_VERCEL_TEAM_ID`.
 */
export async function getVercelUsage(
  range: UsageRange = monthToDateRange(),
): Promise<VercelUsageResult> {
  const token = process.env.OPS_VERCEL_TOKEN;
  const teamId = process.env.OPS_VERCEL_TEAM_ID;

  if (!token || !teamId) {
    const missing = [
      token ? null : "OPS_VERCEL_TOKEN",
      teamId ? null : "OPS_VERCEL_TEAM_ID",
    ].filter((name): name is string => name !== null);
    return unavailable(
      "not-configured",
      `${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} not set.`,
    );
  }

  try {
    const url = new URL("https://api.vercel.com/v1/billing/charges");
    url.searchParams.set("from", range.from);
    url.searchParams.set("to", range.to);
    url.searchParams.set("teamId", teamId);

    const res = await getJson(url.toString(), token);
    if (!res.ok) {
      await reportError(
        new Error(`Vercel billing API returned ${res.status}: ${res.body}`),
        {
          scope: "ops-usage",
          action: "getVercelUsage",
          extra: { status: res.status, from: range.from, to: range.to },
        },
      );
      return unavailable(
        "error",
        res.status === 401 || res.status === 403
          ? `Vercel rejected the token (HTTP ${res.status}). Check OPS_VERCEL_TOKEN scope and OPS_VERCEL_TEAM_ID.`
          : `Vercel billing API returned HTTP ${res.status}.`,
      );
    }

    const body = record(res.data);
    const currency = currencyCode(body.pricingUnit);
    const period = record(body.period);

    const services: VercelServiceLine[] = (
      Array.isArray(body.services) ? body.services : []
    )
      .map((entry): VercelServiceLine => {
        const service = record(entry);
        return {
          name: text(service.name, "Unnamed service"),
          pricingQuantity: num(service.pricingQuantity),
          pricingUnit: text(service.pricingUnit, currency),
          effectiveCost: num(service.effectiveCost),
          billedCost: num(service.billedCost),
        };
      })
      .sort(
        (a, b) =>
          b.effectiveCost - a.effectiveCost || b.billedCost - a.billedCost,
      );

    // Prefer the vendor's own totals; fall back to summing the vendor's own
    // line items. Either way the arithmetic stays inside Vercel's numbers.
    const totalsRaw = record(body.totals);
    const hasVendorTotals =
      typeof totalsRaw.effectiveCost === "number" &&
      typeof totalsRaw.billedCost === "number";

    return {
      ok: true,
      provenance: "vendor-reported",
      period: {
        from: text(period.from, range.from),
        to: text(period.to, range.to),
      },
      currency,
      chargeCount: num(body.chargeCount),
      services,
      totals: hasVendorTotals
        ? {
            effectiveCost: num(totalsRaw.effectiveCost),
            billedCost: num(totalsRaw.billedCost),
            source: "vendor",
          }
        : {
            effectiveCost: services.reduce((s, l) => s + l.effectiveCost, 0),
            billedCost: services.reduce((s, l) => s + l.billedCost, 0),
            source: "summed-line-items",
          },
    };
  } catch (error) {
    await reportError(error, { scope: "ops-usage", action: "getVercelUsage" });
    return unavailable("error", reachFailureReason("Vercel billing", error));
  }
}

/* ------------------------------------------------------------------ */
/* Neon                                                               */
/* ------------------------------------------------------------------ */

/**
 * Measured Neon consumption for the current billing period, priced at
 * published Launch list rates. Requires `NEON_API_KEY` and `NEON_PROJECT_ID`.
 *
 * The counters are Neon's; the dollars are ours. Callers must render them
 * as computed, not billed.
 */
export async function getNeonUsage(): Promise<NeonUsageResult> {
  const apiKey = process.env.NEON_API_KEY;
  const projectId = process.env.NEON_PROJECT_ID;

  if (!apiKey || !projectId) {
    const missing = [
      apiKey ? null : "NEON_API_KEY",
      projectId ? null : "NEON_PROJECT_ID",
    ].filter((name): name is string => name !== null);
    return unavailable(
      "not-configured",
      `${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} not set.`,
    );
  }

  try {
    const res = await getJson(
      `https://console.neon.tech/api/v2/projects/${encodeURIComponent(projectId)}`,
      apiKey,
    );
    if (!res.ok) {
      await reportError(
        new Error(`Neon API returned ${res.status}: ${res.body}`),
        {
          scope: "ops-usage",
          action: "getNeonUsage",
          extra: { status: res.status, projectId },
        },
      );
      return unavailable(
        "error",
        res.status === 401 || res.status === 403
          ? `Neon rejected the key (HTTP ${res.status}). Check NEON_API_KEY.`
          : res.status === 404
            ? `Neon has no project ${projectId} (HTTP 404). Check NEON_PROJECT_ID.`
            : `Neon API returned HTTP ${res.status}.`,
      );
    }

    // The endpoint wraps the project; tolerate a bare object too.
    const body = record(res.data);
    const project = record(body.project ?? body);

    const computeTimeSeconds = num(project.compute_time_seconds);
    const storageBytes = num(project.synthetic_storage_size);
    const dataTransferBytes = num(project.data_transfer_bytes);

    const computeCuHours = computeTimeSeconds / 3600;
    const storageGb = storageBytes / BYTES_PER_GB;
    const dataTransferGb = dataTransferBytes / BYTES_PER_GB;
    const billableEgressGb = Math.max(
      0,
      dataTransferGb - NEON_RATES.egressIncludedGb,
    );

    const lines: NeonUsageLine[] = [
      {
        name: "Compute",
        quantity: computeCuHours,
        unit: "CU-hours",
        cost: computeCuHours * NEON_RATES.computePerCuHour,
        basis: `compute_time_seconds ÷ 3600 × $${NEON_RATES.computePerCuHour}/CU-hour`,
      },
      {
        name: "Storage",
        quantity: storageGb,
        unit: "GB",
        // A point-in-time size priced at a monthly rate: this is what a full
        // month at today's size costs, not what has accrued so far.
        cost: storageGb * NEON_RATES.storagePerGbMonth,
        basis: `synthetic_storage_size × $${NEON_RATES.storagePerGbMonth}/GB-month (a full month at today's size)`,
      },
      {
        name: "Data transfer",
        quantity: dataTransferGb,
        unit: "GB",
        cost: billableEgressGb * NEON_RATES.egressPerGbOverage,
        basis: `data_transfer_bytes, first ${NEON_RATES.egressIncludedGb} GB included, then × $${NEON_RATES.egressPerGbOverage}/GB`,
      },
    ];

    return {
      ok: true,
      provenance: "computed-at-list-rates",
      projectId,
      period: {
        from: isoOrNull(project.consumption_period_start),
        to: isoOrNull(project.consumption_period_end),
      },
      measured: {
        computeTimeSeconds,
        computeCuHours,
        storageBytes,
        storageGb,
        dataTransferBytes,
        dataTransferGb,
      },
      rates: NEON_RATES,
      lines,
      computedTotal: lines.reduce((sum, line) => sum + line.cost, 0),
    };
  } catch (error) {
    await reportError(error, { scope: "ops-usage", action: "getNeonUsage" });
    return unavailable("error", reachFailureReason("Neon", error));
  }
}
