import {
  getNeonUsage,
  getVercelUsage,
  type NeonUsage,
  type NeonUsageResult,
  type UsageUnavailable,
  type VercelUsage,
  type VercelUsageResult,
} from "@/lib/ops/usage";

/**
 * Usage & billing panel. Server component — the vendor tokens never leave the
 * server and the tables ship as HTML.
 *
 * The panel's job is provenance as much as numbers: Vercel's column is the
 * vendor's own billing output, Neon's is our arithmetic over Neon's measured
 * counters. They are shown side by side and deliberately never summed — see
 * the note under the grid.
 */

/* ------------------------------------------------------------------ */
/* Formatting                                                         */
/* ------------------------------------------------------------------ */

function money(value: number, currency = "USD"): string {
  const fmt = (v: number) =>
    v.toLocaleString("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    });
  // Sub-cent lines are real usage, so don't round them away to a flat $0.00.
  if (value !== 0 && Math.abs(value) < 0.005) return `<${fmt(0.01)}`;
  return fmt(value);
}

function count(value: number): string {
  const digits = value !== 0 && Math.abs(value) < 1 ? 3 : 2;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

/** A vendor line priced in the billing currency reads better as money. */
function quantity(value: number, unit: string, currency: string): string {
  if (unit.toUpperCase() === currency) return money(value, currency);
  return unit ? `${count(value)} ${unit}` : count(value);
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function period(from: string | null, to: string | null): string {
  if (!from && !to) return "Period not reported";
  return `${fmtDate(from)} — ${fmtDate(to)} (UTC)`;
}

/* ------------------------------------------------------------------ */
/* Shell pieces                                                       */
/* ------------------------------------------------------------------ */

const cellClasses = "px-4 py-2.5";
const headClasses = "label-spaced px-4 py-3 text-muted-foreground";

function ProvenanceBadge({
  label,
  tone,
}: {
  label: string;
  tone: "vendor" | "computed";
}) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
        tone === "vendor"
          ? "border-gold/50 text-gold"
          : "border-border text-muted-foreground"
      }`}
    >
      {label}
    </span>
  );
}

function ProviderCard({
  title,
  meta,
  badge,
  tone,
  note,
  children,
}: {
  title: string;
  meta: string;
  badge: string;
  tone: "vendor" | "computed";
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-sm border border-border/70 bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
        <div>
          <h3 className="font-display text-base font-semibold tracking-tight">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p>
        </div>
        <ProvenanceBadge label={badge} tone={tone} />
      </header>
      <p className="border-b border-border/40 px-4 py-2.5 text-xs text-muted-foreground">
        {note}
      </p>
      {children}
    </section>
  );
}

/**
 * The whole point of the panel is that a missing number stays missing. No
 * placeholder figures, no last-known values — just what is wrong and how to
 * fix it.
 */
function UnavailableCard({
  title,
  result,
  envVars,
}: {
  title: string;
  result: UsageUnavailable;
  envVars: string;
}) {
  const notConfigured = result.kind === "not-configured";
  return (
    <section className="overflow-hidden rounded-sm border border-border/70 bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
        <h3 className="font-display text-base font-semibold tracking-tight">
          {title}
        </h3>
        <ProvenanceBadge
          label={notConfigured ? "Not configured" : "Unavailable"}
          tone="computed"
        />
      </header>
      <div className="space-y-2 px-4 py-6 text-sm">
        <p className="text-foreground/80">{result.reason}</p>
        <p className="text-xs text-muted-foreground">
          {notConfigured
            ? `Add ${envVars} to the Vercel project environment and redeploy to light this up.`
            : "Nothing is shown in its place — no estimate is substituted for a figure we could not read."}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Vercel                                                             */
/* ------------------------------------------------------------------ */

function VercelCard({ usage }: { usage: VercelUsage }) {
  // ~30 services come back and most are $0 — those rows carry no signal.
  const visible = usage.services.filter(
    (s) => s.effectiveCost !== 0 || s.billedCost !== 0,
  );
  const hidden = usage.services.length - visible.length;

  const { effectiveCost, billedCost, source } = usage.totals;
  const absorbed = effectiveCost - billedCost;

  return (
    <ProviderCard
      title="Vercel"
      meta={period(usage.period.from, usage.period.to)}
      badge="Vendor-reported"
      tone="vendor"
      note={
        source === "vendor"
          ? "Figures as reported by the Vercel billing API. Effective = what the usage is worth; billed = what we are charged after plan allowances."
          : "Figures as reported by the Vercel billing API; the totals row sums those line items because the API returned none. Effective = what the usage is worth; billed = what we are charged after plan allowances."
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left">
              <th className={headClasses}>Line item</th>
              <th className={`${headClasses} text-right`}>Quantity</th>
              <th className={`${headClasses} text-right`}>Effective</th>
              <th className={`${headClasses} text-right`}>Billed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {visible.map((service, i) => (
              <tr
                key={`${service.name}-${i}`}
                className="transition-colors hover:bg-gold/5"
              >
                <td className={`${cellClasses} font-medium`}>{service.name}</td>
                <td className={`${cellClasses} text-right text-muted-foreground`}>
                  {quantity(
                    service.pricingQuantity,
                    service.pricingUnit,
                    usage.currency,
                  )}
                </td>
                <td className={`${cellClasses} text-right`}>
                  {money(service.effectiveCost, usage.currency)}
                </td>
                <td className={`${cellClasses} text-right`}>
                  {money(service.billedCost, usage.currency)}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  No billable usage reported for this period.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-border/60">
              <td className={`${cellClasses} label-spaced text-muted-foreground`}>
                Total
              </td>
              <td className={cellClasses} />
              <td className={`${cellClasses} text-right font-semibold`}>
                {money(effectiveCost, usage.currency)}
              </td>
              <td
                className={`${cellClasses} text-right font-semibold text-gold`}
              >
                {money(billedCost, usage.currency)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="space-y-1 border-t border-border/40 px-4 py-3 text-xs text-muted-foreground">
        <p>
          {absorbed > 0
            ? `${money(absorbed, usage.currency)} of this period's usage is absorbed by plan allowances. That headroom is the margin before the plan is outgrown.`
            : absorbed === 0
              ? "No usage was absorbed by plan allowances this period — every dollar of usage is billed."
              : "Billed exceeds effective cost this period, which usually means a fixed plan or seat charge is in the mix."}
        </p>
        <p>
          {usage.chargeCount}{" "}
          {usage.chargeCount === 1 ? "charge" : "charges"} in period
          {hidden > 0
            ? ` · ${hidden} zero-cost ${hidden === 1 ? "service" : "services"} hidden`
            : ""}
        </p>
      </div>
    </ProviderCard>
  );
}

/* ------------------------------------------------------------------ */
/* Neon                                                               */
/* ------------------------------------------------------------------ */

function NeonCard({ usage }: { usage: NeonUsage }) {
  return (
    <ProviderCard
      title="Neon"
      meta={period(usage.period.from, usage.period.to)}
      badge="Computed at list rates"
      tone="computed"
      note="Neon exposes measured consumption, not dollars. The quantities below are Neon's counters; the costs are ours — consumption multiplied by published Launch list rates. Treat them as an estimate, not an invoice."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left">
              <th className={headClasses}>Line item</th>
              <th className={`${headClasses} text-right`}>Measured</th>
              <th className={`${headClasses} text-right`}>Computed cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {usage.lines.map((line) => (
              <tr key={line.name} className="transition-colors hover:bg-gold/5">
                <td className={cellClasses}>
                  <span className="font-medium">{line.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {line.basis}
                  </span>
                </td>
                <td className={`${cellClasses} text-right align-top`}>
                  {count(line.quantity)}{" "}
                  <span className="text-muted-foreground">{line.unit}</span>
                </td>
                <td className={`${cellClasses} text-right align-top`}>
                  {money(line.cost)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border/60">
              <td className={`${cellClasses} label-spaced text-muted-foreground`}>
                Computed total
              </td>
              <td className={cellClasses} />
              <td className={`${cellClasses} text-right font-semibold`}>
                {money(usage.computedTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="border-t border-border/40 px-4 py-3 text-xs text-muted-foreground">
        Rates applied: ${usage.rates.computePerCuHour}/CU-hour compute, $
        {usage.rates.storagePerGbMonth}/GB-month storage,{" "}
        {usage.rates.egressIncludedGb} GB egress included then $
        {usage.rates.egressPerGbOverage}/GB. Raw counters:{" "}
        {count(usage.measured.computeTimeSeconds)} compute-seconds,{" "}
        {count(usage.measured.storageGb)} GB stored,{" "}
        {count(usage.measured.dataTransferGb)} GB transferred.
      </p>
    </ProviderCard>
  );
}

/* ------------------------------------------------------------------ */
/* Panel                                                              */
/* ------------------------------------------------------------------ */

export async function UsagePanel({
  vercel,
  neon,
}: {
  /** Pass pre-fetched results to share them with the rest of the page. */
  vercel?: VercelUsageResult;
  neon?: NeonUsageResult;
}) {
  const [vercelUsage, neonUsage] = await Promise.all([
    vercel ?? getVercelUsage(),
    neon ?? getNeonUsage(),
  ]);

  return (
    <div className="space-y-4">
      {/* The section heading is owned by the caller's Panel wrapper — this
          component renders body only, or the title appears twice. */}
      <p className="text-sm text-muted-foreground">
        Month to date, straight from each vendor. Vercel reports dollars; Neon
        reports consumption and we price it ourselves.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        {vercelUsage.ok ? (
          <VercelCard usage={vercelUsage} />
        ) : (
          <UnavailableCard
            title="Vercel"
            result={vercelUsage}
            envVars="OPS_VERCEL_TOKEN and OPS_VERCEL_TEAM_ID"
          />
        )}
        {neonUsage.ok ? (
          <NeonCard usage={neonUsage} />
        ) : (
          <UnavailableCard
            title="Neon"
            result={neonUsage}
            envVars="NEON_API_KEY and NEON_PROJECT_ID"
          />
        )}
      </div>

      {vercelUsage.ok && neonUsage.ok && (
        <p className="text-xs text-muted-foreground">
          These two totals are not added together on purpose.{" "}
          {money(vercelUsage.totals.billedCost, vercelUsage.currency)} is an
          amount Vercel will invoice; {money(neonUsage.computedTotal)} is our
          own arithmetic over Neon&apos;s counters. Summing them would launder
          the estimate into a bill.
        </p>
      )}
    </div>
  );
}
