"use client";

import {
  Fragment,
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Bot, Search, Settings, UserRound } from "lucide-react";
import {
  createProgram,
  deleteProgram,
  seedProgramsFromBrands,
  updateProgram,
  type AdminActionState,
} from "@/app/admin/affiliates/actions";
import { Expand } from "@/components/motion/expand";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ErrorBanner,
  RowField,
  SuccessBanner,
  arr,
  checkLabelClasses,
  dangerButtonClasses,
  primaryButtonClasses,
  selectClasses,
  smallButtonClasses,
  str,
} from "./ui";
import { PER_PAGE_OPTIONS } from "./catalog-params";

/* ------------------------------------------------------------------ */
/* Props                                                              */
/* ------------------------------------------------------------------ */

/**
 * Slim row shipped to the client: the program's own columns (all short
 * text), its catalog exposure pre-aggregated in SQL, and dates already
 * serialized to `yyyy-mm-dd`. Product and brand rows themselves NEVER cross
 * this boundary — only the counts and the summed cents (house rule: see
 * `toCatalogProduct` in lib/configurator/queries.ts).
 */
export type AffiliateRow = {
  id: string;
  name: string;
  kind: string;
  network: string | null;
  brandIds: string[];
  status: string;
  blockedOn: string;
  owner: string | null;
  nextAction: string | null;
  dueAt: string | null;
  signupUrl: string | null;
  programUrl: string | null;
  contactEmail: string | null;
  contactName: string | null;
  commissionNote: string | null;
  cookieDays: number | null;
  payoutNote: string | null;
  restrictions: string | null;
  linkFormat: string | null;
  publisherId: string | null;
  hasProductFeed: boolean | null;
  feedUrl: string | null;
  feedNote: string | null;
  adapterImplemented: boolean;
  notes: string | null;
  appliedAt: string | null;
  approvedAt: string | null;
  /** Active catalog products belonging to this program's brands. */
  productCount: number;
  /** Of those, how many carry an MSRP (the average's denominator). */
  pricedCount: number;
  /** Summed MSRP of those products, in cents — the revenue exposure. */
  msrpTotalCents: number;
};

/** Brand picker option — id + name only, never the joined brand row. */
export type BrandOption = { id: string; name: string };

export type AffiliateSort =
  | "exposure"
  | "products"
  | "name"
  | "status"
  | "blocked"
  | "due";

export type AffiliateParams = {
  q: string;
  status: string;
  blocked: string;
  sort: AffiliateSort;
  dir: "asc" | "desc";
  page: number;
  per: number;
};

/* ------------------------------------------------------------------ */
/* Option lists (labels for the native selects)                       */
/* ------------------------------------------------------------------ */

/** Presentation only — app/admin/affiliates/actions.ts re-validates. */
const STATUS_OPTIONS = [
  { value: "not_started", label: "Not started" },
  { value: "researching", label: "Researching" },
  { value: "ready_to_apply", label: "Ready to apply" },
  { value: "applied", label: "Applied" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "live", label: "Live" },
  { value: "rejected", label: "Rejected" },
  { value: "no_program", label: "No program" },
];

const KIND_OPTIONS = [
  { value: "direct", label: "Direct" },
  { value: "network", label: "Network" },
  { value: "marketplace", label: "Marketplace" },
];

const BLOCKED_OPTIONS = [
  { value: "agent", label: "Agent" },
  { value: "human", label: "Human" },
];

const statusBadgeClasses: Record<string, string> = {
  not_started: "border-border text-muted-foreground",
  researching: "border-border text-foreground/80",
  ready_to_apply: "border-gold/40 text-gold/90",
  applied: "border-gold/50 text-gold",
  pending: "border-gold/50 text-gold",
  approved: "border-gold text-gold",
  live: "border-gold bg-gold/10 text-gold",
  rejected: "border-destructive/40 text-destructive",
  no_program: "border-border text-muted-foreground",
};

function labelOf(
  options: { value: string; label: string }[],
  value: string,
): string {
  return options.find((o) => o.value === value)?.label ?? value.replace(/_/g, " ");
}

/* ------------------------------------------------------------------ */
/* Formatting                                                         */
/* ------------------------------------------------------------------ */

function fmtMoney(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function brandLabel(row: AffiliateRow, names: Map<string, string>): string {
  if (row.brandIds.length === 0) return "No brands linked";
  const shown = row.brandIds.slice(0, 3).map((id) => names.get(id) ?? id);
  const extra = row.brandIds.length - shown.length;
  return extra > 0 ? `${shown.join(", ")} +${extra}` : shown.join(", ");
}

/** Days since an ISO date — how long an application has been sitting. */
function daysSince(iso: string): number {
  const then = Date.parse(`${iso}T00:00:00.000Z`);
  return Math.max(0, Math.floor((Date.now() - then) / 86_400_000));
}

function buildUrl(base: AffiliateParams, next: Partial<AffiliateParams>): string {
  const merged = { ...base, ...next };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.status) sp.set("status", merged.status);
  if (merged.blocked) sp.set("blocked", merged.blocked);
  if (merged.sort !== "exposure" || merged.dir !== "desc") {
    sp.set("sort", merged.sort);
    sp.set("dir", merged.dir);
  }
  if (merged.page > 1) sp.set("page", String(merged.page));
  if (merged.per !== 25) sp.set("per", String(merged.per));
  const s = sp.toString();
  return s ? `/admin/affiliates?${s}` : "/admin/affiliates";
}

/* ------------------------------------------------------------------ */
/* Table                                                              */
/* ------------------------------------------------------------------ */

export function AffiliateTable({
  rows,
  total,
  params,
  brands,
  agentQueue,
  humanQueue,
}: {
  rows: AffiliateRow[];
  total: number;
  params: AffiliateParams;
  brands: BrandOption[];
  agentQueue: AffiliateRow[];
  humanQueue: AffiliateRow[];
}) {
  const router = useRouter();
  const brandNames = useMemo(
    () => new Map(brands.map((b) => [b.id, b.name])),
    [brands],
  );

  /* -------------------- URL-driven filters -------------------- */

  const [search, setSearch] = useState(params.q);
  const [pushedQ, setPushedQ] = useState<string | null>(null);
  // Adjust-during-render: reset the input only on EXTERNAL q changes, never
  // on the value we pushed ourselves (same guard as the catalog table).
  const [lastQ, setLastQ] = useState(params.q);
  if (lastQ !== params.q) {
    setLastQ(params.q);
    if (params.q !== pushedQ) setSearch(params.q);
  }
  useEffect(() => {
    if (search === params.q) return;
    const t = setTimeout(() => {
      setPushedQ(search);
      router.replace(buildUrl(params, { q: search, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search, params, router]);

  const go = (next: Partial<AffiliateParams>) =>
    router.push(buildUrl(params, next));

  const toggleSort = (col: AffiliateSort) =>
    go({
      sort: col,
      dir: params.sort === col && params.dir === "desc" ? "asc" : "desc",
      page: 1,
    });

  /* -------------------- open form (one at a time) -------------------- */

  const [openKey, setOpenKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Stable so ProgramForm's "collapse on success" effect doesn't re-fire.
  const closeRow = useCallback(() => setOpenKey(null), []);
  const closeCreate = useCallback(() => setCreating(false), []);

  const maxPage = Math.max(1, Math.ceil(total / params.per));
  const from = total === 0 ? 0 : (params.page - 1) * params.per + 1;
  const to = Math.min(total, params.page * params.per);
  const filtered = Boolean(params.q || params.status || params.blocked);

  const sortButton = (label: string, col: AffiliateSort) => {
    const active = params.sort === col;
    return (
      <button
        type="button"
        onClick={() => toggleSort(col)}
        className={`inline-flex items-center gap-1 transition-colors ${
          active ? "text-gold" : "hover:text-foreground"
        }`}
      >
        {label}
        {active &&
          (params.dir === "asc" ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          ))}
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {/* ---------------- work queues ---------------- */}

      <div className="grid gap-6 lg:grid-cols-2">
        <Queue
          title="Waiting on agents"
          hint="Research: does a program exist, signup URL, commission, cookie window, network, product feed."
          icon={<Bot className="size-4 text-gold" />}
          rows={agentQueue}
          keyPrefix="agent"
          brands={brands}
          openKey={openKey}
          setOpenKey={setOpenKey}
          closeRow={closeRow}
        />
        <Queue
          title="Waiting on a human"
          hint="Applying, negotiating, signing — anything needing LLC identity or tax info."
          icon={<UserRound className="size-4 text-gold" />}
          rows={humanQueue}
          keyPrefix="human"
          brands={brands}
          openKey={openKey}
          setOpenKey={setOpenKey}
          closeRow={closeRow}
        />
      </div>

      {/* ---------------- all programs ---------------- */}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="label-spaced text-gold">All programs</p>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className={`${smallButtonClasses} ml-auto`}
          >
            {creating ? "Close" : "New program"}
          </button>
        </div>

        <Expand show={creating}>
          <div className="rounded-sm border border-border/70 bg-card p-5">
            <p className="label-spaced mb-2 text-muted-foreground">New program</p>
            <ProgramForm brands={brands} onDone={closeCreate} />
          </div>
        </Expand>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 left-2.5 my-auto size-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search program, network, or owner…"
              className="w-64 pl-8"
            />
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={params.status}
              onChange={(e) => go({ status: e.target.value, page: 1 })}
              className={`${selectClasses} w-44`}
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={params.blocked}
              onChange={(e) => go({ blocked: e.target.value, page: 1 })}
              className={`${selectClasses} w-40`}
            >
              <option value="">Anyone</option>
              {BLOCKED_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  Waiting on {o.label.toLowerCase()}
                </option>
              ))}
            </select>
            <span className="label-spaced text-muted-foreground">Per page</span>
            <select
              value={params.per}
              onChange={(e) => go({ per: Number(e.target.value), page: 1 })}
              className={`${selectClasses} w-20`}
            >
              {PER_PAGE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
          <table className="w-full min-w-[820px] text-xs md:min-w-[960px] md:text-sm">
            <thead>
              <tr className="border-b border-border/70 text-left">
                <th className="label-spaced px-2.5 py-2 text-muted-foreground md:px-4 md:py-3">
                  {sortButton("Program", "name")}
                </th>
                <th className="label-spaced px-2.5 py-2 text-right text-muted-foreground md:px-4 md:py-3">
                  {sortButton("Products", "products")}
                </th>
                <th className="label-spaced px-2.5 py-2 text-right text-muted-foreground md:px-4 md:py-3">
                  {sortButton("Exposure", "exposure")}
                </th>
                <th className="label-spaced px-2.5 py-2 text-muted-foreground md:px-4 md:py-3">
                  {sortButton("Status", "status")}
                </th>
                <th className="label-spaced px-2.5 py-2 text-muted-foreground md:px-4 md:py-3">
                  {sortButton("Blocked on", "blocked")}
                </th>
                <th className="label-spaced px-2.5 py-2 text-muted-foreground md:px-4 md:py-3">
                  {sortButton("Next action", "due")}
                </th>
                <th className="label-spaced px-2.5 py-2 text-right text-muted-foreground md:px-4 md:py-3">
                  Edit
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const key = `table:${row.id}`;
                const open = openKey === key;
                return (
                  <Fragment key={key}>
                    <tr
                      className={`border-b border-border/40 transition-colors ${
                        open ? "bg-gold/5" : "hover:bg-gold/5"
                      }`}
                    >
                      <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                        <span className="font-medium text-foreground">
                          {row.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {brandLabel(row, brandNames)}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums md:px-4 md:py-2.5">
                        {row.productCount}
                      </td>
                      <td className="px-2.5 py-2 text-right md:px-4 md:py-2.5">
                        <span className="tabular-nums font-medium">
                          {fmtMoney(row.msrpTotalCents)}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {row.pricedCount > 0
                            ? `avg ${fmtMoney(row.msrpTotalCents / row.pricedCount)}`
                            : "no MSRP"}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                        <BlockedBadge blockedOn={row.blockedOn} />
                      </td>
                      <td className="max-w-xs px-2.5 py-2 md:px-4 md:py-2.5">
                        <span className="block truncate">
                          {row.nextAction ?? (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </span>
                        {(row.dueAt || row.owner) && (
                          <span className="block text-xs text-muted-foreground">
                            {[row.owner, row.dueAt ? `due ${fmtDate(row.dueAt)}` : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right md:px-4 md:py-2.5">
                        <button
                          type="button"
                          onClick={() => setOpenKey(open ? null : key)}
                          className={smallButtonClasses}
                        >
                          {open ? "Close" : "Edit"}
                        </button>
                      </td>
                    </tr>
                    {/* Collapsed = zero-height row, so no border here or the
                        table would paint a doubled rule under every program. */}
                    <tr>
                      <td colSpan={7} className="p-0">
                        <Expand show={open}>
                          <div className="border-t border-border/40 bg-background/40 px-2.5 py-4 md:px-4">
                            <ProgramForm
                              program={row}
                              brands={brands}
                              onDone={closeRow}
                            />
                          </div>
                        </Expand>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-2.5 py-12 text-center text-muted-foreground md:px-4"
                  >
                    {filtered
                      ? "No programs match these filters."
                      : "No programs yet. Seed the queue from your catalog brands above."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {total === 0 ? "0 programs" : `Showing ${from}–${to} of ${total}`}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => go({ page: params.page - 1 })}
              disabled={params.page <= 1}
              className={smallButtonClasses}
            >
              Prev
            </button>
            <span className="text-xs text-muted-foreground">
              Page {params.page} of {maxPage}
            </span>
            <button
              type="button"
              onClick={() => go({ page: params.page + 1 })}
              disabled={params.page >= maxPage}
              className={smallButtonClasses}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Seed bar                                                           */
/* ------------------------------------------------------------------ */

/**
 * Setup actions, behind a gear. Seeding is a once-per-catalog-expansion
 * operation, not daily work — leaving it inline at the top of the page put a
 * bulk write where the eye lands first.
 */
export function SeedBar({ uncoveredBrandCount }: { uncoveredBrandCount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const run = () => {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await seedProgramsFromBrands();
      if (!result.ok) {
        setError(result.error ?? "Something went wrong.");
        return;
      }
      setMessage(
        result.created === 0
          ? "Every catalog brand is already covered by a program."
          : `Created ${result.created} program${result.created === 1 ? "" : "s"}, skipped ${result.skipped} already covered.`,
      );
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Setup actions"
        title="Setup actions"
        className="inline-flex size-8 items-center justify-center rounded-sm border border-border text-muted-foreground transition-colors hover:border-gold hover:text-foreground"
      >
        <Settings
          className={`size-3.5 transition-transform ${open ? "rotate-45" : ""}`}
        />
      </button>

      <Expand show={open}>
        <div className="mt-2 w-full rounded-sm border border-border/70 bg-card px-4 py-3 sm:w-[28rem]">
          <p className="text-sm font-medium">
            {uncoveredBrandCount === 0
              ? "Every catalog brand has a program row."
              : `${uncoveredBrandCount} catalog brand${uncoveredBrandCount === 1 ? "" : "s"} with no program row.`}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Seeding creates a not-started, agent-blocked row per uncovered
            brand. Safe to re-run — coverage is derived from linked brands.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={pending || uncoveredBrandCount === 0}
              className={smallButtonClasses}
            >
              {pending ? "Seeding…" : "Seed from catalog brands"}
            </button>
            {message && <span className="text-xs text-gold">{message}</span>}
            {error && (
              <span className="text-xs text-destructive">{error}</span>
            )}
          </div>
        </div>
      </Expand>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Queues                                                             */
/* ------------------------------------------------------------------ */

const QUEUE_PREVIEW = 6;

function Queue({
  title,
  hint,
  icon,
  rows,
  keyPrefix,
  brands,
  openKey,
  setOpenKey,
  closeRow,
}: {
  title: string;
  hint: string;
  icon: React.ReactNode;
  rows: AffiliateRow[];
  keyPrefix: string;
  brands: BrandOption[];
  openKey: string | null;
  setOpenKey: (key: string | null) => void;
  closeRow: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const head = rows.slice(0, QUEUE_PREVIEW);
  const tail = rows.slice(QUEUE_PREVIEW);

  const card = (row: AffiliateRow) => {
    const key = `${keyPrefix}:${row.id}`;
    const open = openKey === key;
    return (
      <div key={key} className="border-b border-border/40 last:border-0">
        <div className="flex flex-wrap items-start gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{row.name}</span>
              <StatusBadge status={row.status} />
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {row.nextAction ?? "No next action set."}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {row.productCount} product{row.productCount === 1 ? "" : "s"} ·{" "}
              {fmtMoney(row.msrpTotalCents)} exposure
              {row.owner ? ` · ${row.owner}` : ""}
              {row.dueAt ? ` · due ${fmtDate(row.dueAt)}` : ""}
              {row.appliedAt && !row.approvedAt
                ? ` · applied ${daysSince(row.appliedAt)}d ago`
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpenKey(open ? null : key)}
            className={smallButtonClasses}
          >
            {open ? "Close" : "Work it"}
          </button>
        </div>
        <Expand show={open}>
          <div className="border-t border-border/40 bg-background/40 px-4 py-4">
            <ProgramForm program={row} brands={brands} onDone={closeRow} />
          </div>
        </Expand>
      </div>
    );
  };

  const exposure = rows.reduce((sum, r) => sum + r.msrpTotalCents, 0);

  return (
    <section className="rounded-sm border border-border/70 bg-card">
      <header className="border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="label-spaced text-foreground">{title}</h3>
          <span className="ml-auto text-xs text-muted-foreground">
            {rows.length} open · {fmtMoney(exposure)}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </header>

      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
          Nothing in this queue.
        </p>
      ) : (
        <>
          <div>{head.map(card)}</div>
          <Expand show={showAll}>
            <div className="border-t border-border/40">{tail.map(card)}</div>
          </Expand>
          {tail.length > 0 && (
            <div className="border-t border-border/40 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
              >
                {showAll ? "Show less" : `Show ${tail.length} more`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Badges                                                             */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
        statusBadgeClasses[status] ?? statusBadgeClasses.not_started
      }`}
    >
      {labelOf(STATUS_OPTIONS, status)}
    </span>
  );
}

function BlockedBadge({ blockedOn }: { blockedOn: string }) {
  const agent = blockedOn === "agent";
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      {agent ? (
        <Bot className="size-3.5 text-gold" />
      ) : (
        <UserRound className="size-3.5 text-gold" />
      )}
      {labelOf(BLOCKED_OPTIONS, blockedOn)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Create / edit form                                                 */
/* ------------------------------------------------------------------ */

const initialState: AdminActionState = { ok: false };

/** Fields living inside the collapsible research panel (see actions.ts). */
const DETAIL_KEYS = [
  "signupUrl",
  "programUrl",
  "contactEmail",
  "contactName",
  "commissionNote",
  "cookieDays",
  "payoutNote",
  "restrictions",
  "linkFormat",
  "publisherId",
  "hasProductFeed",
  "feedUrl",
  "feedNote",
  "adapterImplemented",
  "notes",
];

function ProgramForm({
  program,
  brands,
  onDone,
}: {
  program?: AffiliateRow;
  brands: BrandOption[];
  onDone: () => void;
}) {
  const isCreate = !program;
  const action = program ? updateProgram : createProgram;
  const [state, formAction, pending] = useActionState(action, initialState);
  const err = state.fieldErrors ?? {};
  const v = state.values;

  // A successful create collapses the panel (the new row is already in the
  // refreshed table); an edit stays open so the admin sees it saved.
  useEffect(() => {
    if (state.ok && isCreate) onDone();
  }, [state.ok, isCreate, onDone]);

  const initialBrandIds = v ? arr(v.brandIds) : (program?.brandIds ?? []);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initialBrandIds),
  );
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [brandQuery, setBrandQuery] = useState("");
  // Re-open the research panel after a validation error if anything was
  // typed into it — the form remounts on error and would otherwise hide
  // (and, on create, silently drop) that work.
  const [detailsOpen, setDetailsOpen] = useState(
    () => Boolean(v) && DETAIL_KEYS.some((k) => str(v?.[k]) !== ""),
  );

  const visibleBrands = brandQuery.trim()
    ? brands.filter((b) =>
        b.name.toLowerCase().includes(brandQuery.trim().toLowerCase()),
      )
    : brands;

  const toggleBrand = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const dv = (key: string, fallback: string | number | null | undefined) =>
    v ? str(v[key]) : fallback == null ? "" : String(fallback);

  return (
    <form
      key={state.error ? JSON.stringify(state.values) : "idle"}
      action={formAction}
      className="space-y-4"
      noValidate
    >
      {program && <input type="hidden" name="programId" value={program.id} />}
      {/* Selection lives in state so filtering the picker can't drop a
          checked brand that scrolled out of the list. */}
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="brandIds" value={id} />
      ))}

      <div className="rounded-sm border border-border/60 bg-card">
        <div className="px-4">
          <RowField label="Program" htmlFor={`name-${program?.id ?? "new"}`} error={err.name}>
            <Input
              id={`name-${program?.id ?? "new"}`}
              name="name"
              defaultValue={dv("name", program?.name)}
              placeholder="Fanatec"
            />
          </RowField>

          <RowField
            label="Brands"
            error={err.brandIds}
            help="Drives the exposure column — which catalog brands this program would monetize."
          >
            <button
              type="button"
              onClick={() => setBrandsOpen((o) => !o)}
              className={smallButtonClasses}
            >
              {selected.size === 0
                ? "Link brands"
                : `${selected.size} linked${brandsOpen ? "" : " — edit"}`}
            </button>
            <Expand show={brandsOpen}>
              <div className="mt-2 space-y-2">
                <Input
                  value={brandQuery}
                  onChange={(e) => setBrandQuery(e.target.value)}
                  placeholder="Filter brands…"
                  className="h-9"
                />
                <div className="grid max-h-64 gap-1.5 overflow-y-auto rounded-sm border border-border/60 p-2 sm:grid-cols-2">
                  {visibleBrands.map((b) => (
                    <label key={b.id} className={checkLabelClasses}>
                      <input
                        type="checkbox"
                        checked={selected.has(b.id)}
                        onChange={() => toggleBrand(b.id)}
                        className="size-4 accent-gold"
                      />
                      {b.name}
                    </label>
                  ))}
                  {visibleBrands.length === 0 && (
                    <p className="px-1 py-2 text-xs text-muted-foreground">
                      No brands match.
                    </p>
                  )}
                </div>
              </div>
            </Expand>
          </RowField>

          <RowField label="Kind" htmlFor={`kind-${program?.id ?? "new"}`} error={err.kind}>
            <select
              id={`kind-${program?.id ?? "new"}`}
              name="kind"
              defaultValue={dv("kind", program?.kind ?? "direct")}
              className={selectClasses}
            >
              {KIND_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </RowField>

          <RowField
            label="Network"
            htmlFor={`network-${program?.id ?? "new"}`}
            error={err.network}
            help="Impact, ShareASale, Awin… — leave blank for direct programs."
          >
            <Input
              id={`network-${program?.id ?? "new"}`}
              name="network"
              defaultValue={dv("network", program?.network)}
              placeholder="Impact"
            />
          </RowField>

          <RowField label="Status" htmlFor={`status-${program?.id ?? "new"}`} error={err.status}>
            <select
              id={`status-${program?.id ?? "new"}`}
              name="status"
              defaultValue={dv("status", program?.status ?? "not_started")}
              className={selectClasses}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </RowField>

          <RowField
            label="Blocked on"
            htmlFor={`blockedOn-${program?.id ?? "new"}`}
            error={err.blockedOn}
            help="Agent = research. Human = applying, negotiating, tax identity."
          >
            <select
              id={`blockedOn-${program?.id ?? "new"}`}
              name="blockedOn"
              defaultValue={dv("blockedOn", program?.blockedOn ?? "agent")}
              className={selectClasses}
            >
              {BLOCKED_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </RowField>

          <RowField label="Owner" htmlFor={`owner-${program?.id ?? "new"}`} error={err.owner}>
            <Input
              id={`owner-${program?.id ?? "new"}`}
              name="owner"
              defaultValue={dv("owner", program?.owner)}
              placeholder="Mark, Gray, or an agent name"
            />
          </RowField>

          <RowField
            label="Next action"
            htmlFor={`nextAction-${program?.id ?? "new"}`}
            error={err.nextAction}
          >
            <Textarea
              id={`nextAction-${program?.id ?? "new"}`}
              name="nextAction"
              rows={2}
              defaultValue={dv("nextAction", program?.nextAction)}
              placeholder="Find the signup URL and commission rate."
            />
          </RowField>

          <RowField label="Due" htmlFor={`dueAt-${program?.id ?? "new"}`} error={err.dueAt}>
            <Input
              id={`dueAt-${program?.id ?? "new"}`}
              name="dueAt"
              type="date"
              defaultValue={dv("dueAt", program?.dueAt)}
              className="w-48"
            />
          </RowField>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDetailsOpen((o) => !o)}
        className={smallButtonClasses}
      >
        {detailsOpen ? "Hide research details" : "Research & integration details"}
      </button>

      <Expand show={detailsOpen}>
        <div className="rounded-sm border border-border/60 bg-card">
          {/* Tells the action these fields were actually submitted — without
              it a collapsed panel would post nothing and blank the columns. */}
          <input type="hidden" name="detailsPresent" value="1" />
          <div className="px-4">
            <RowField
              label="Signup URL"
              htmlFor={`signupUrl-${program?.id ?? "new"}`}
              error={err.signupUrl}
            >
              <Input
                id={`signupUrl-${program?.id ?? "new"}`}
                name="signupUrl"
                defaultValue={dv("signupUrl", program?.signupUrl)}
                placeholder="https://…/affiliates/apply"
              />
            </RowField>
            <RowField
              label="Program URL"
              htmlFor={`programUrl-${program?.id ?? "new"}`}
              error={err.programUrl}
            >
              <Input
                id={`programUrl-${program?.id ?? "new"}`}
                name="programUrl"
                defaultValue={dv("programUrl", program?.programUrl)}
                placeholder="https://…/affiliate-program"
              />
            </RowField>
            <RowField
              label="Contact"
              htmlFor={`contactName-${program?.id ?? "new"}`}
              error={err.contactName}
            >
              <Input
                id={`contactName-${program?.id ?? "new"}`}
                name="contactName"
                defaultValue={dv("contactName", program?.contactName)}
                placeholder="Partnerships manager"
              />
            </RowField>
            <RowField
              label="Contact email"
              htmlFor={`contactEmail-${program?.id ?? "new"}`}
              error={err.contactEmail}
            >
              <Input
                id={`contactEmail-${program?.id ?? "new"}`}
                name="contactEmail"
                defaultValue={dv("contactEmail", program?.contactEmail)}
                placeholder="affiliates@brand.com"
              />
            </RowField>
            <RowField
              label="Commission"
              htmlFor={`commissionNote-${program?.id ?? "new"}`}
              error={err.commissionNote}
            >
              <Input
                id={`commissionNote-${program?.id ?? "new"}`}
                name="commissionNote"
                defaultValue={dv("commissionNote", program?.commissionNote)}
                placeholder="5% on hardware, 2% on accessories"
              />
            </RowField>
            <RowField
              label="Cookie window"
              htmlFor={`cookieDays-${program?.id ?? "new"}`}
              error={err.cookieDays}
            >
              <Input
                id={`cookieDays-${program?.id ?? "new"}`}
                name="cookieDays"
                type="number"
                min={0}
                max={3650}
                defaultValue={dv("cookieDays", program?.cookieDays)}
                className="w-28"
                placeholder="30"
              />
            </RowField>
            <RowField
              label="Payout"
              htmlFor={`payoutNote-${program?.id ?? "new"}`}
              error={err.payoutNote}
            >
              <Input
                id={`payoutNote-${program?.id ?? "new"}`}
                name="payoutNote"
                defaultValue={dv("payoutNote", program?.payoutNote)}
                placeholder="Net 60, $50 minimum, PayPal"
              />
            </RowField>
            <RowField
              label="Restrictions"
              htmlFor={`restrictions-${program?.id ?? "new"}`}
              error={err.restrictions}
            >
              <Textarea
                id={`restrictions-${program?.id ?? "new"}`}
                name="restrictions"
                rows={2}
                defaultValue={dv("restrictions", program?.restrictions)}
                placeholder="No paid search on brand terms, US traffic only…"
              />
            </RowField>
            <RowField
              label="Link format"
              htmlFor={`linkFormat-${program?.id ?? "new"}`}
              error={err.linkFormat}
              help="Deep-link/tracking format we'd write into offers.url."
            >
              <Input
                id={`linkFormat-${program?.id ?? "new"}`}
                name="linkFormat"
                defaultValue={dv("linkFormat", program?.linkFormat)}
                placeholder="https://brand.com/{path}?aff={publisherId}"
              />
            </RowField>
            <RowField
              label="Publisher id"
              htmlFor={`publisherId-${program?.id ?? "new"}`}
              error={err.publisherId}
            >
              <Input
                id={`publisherId-${program?.id ?? "new"}`}
                name="publisherId"
                defaultValue={dv("publisherId", program?.publisherId)}
                placeholder="Assigned once approved"
              />
            </RowField>
            <RowField
              label="Product feed"
              htmlFor={`hasProductFeed-${program?.id ?? "new"}`}
              error={err.hasProductFeed}
              help="Price source only — a feed earns nothing. Most of ours are the brand's own public Shopify/Woo endpoint, not an affiliate datafeed, so a Yes here does NOT mean the brand is handled. Still pursue the program."
            >
              <select
                id={`hasProductFeed-${program?.id ?? "new"}`}
                name="hasProductFeed"
                defaultValue={
                  v
                    ? str(v.hasProductFeed)
                    : program?.hasProductFeed == null
                      ? ""
                      : program.hasProductFeed
                        ? "yes"
                        : "no"
                }
                className={selectClasses}
              >
                <option value="">Unknown</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </RowField>
            <RowField
              label="Feed URL"
              htmlFor={`feedUrl-${program?.id ?? "new"}`}
              error={err.feedUrl}
            >
              <Input
                id={`feedUrl-${program?.id ?? "new"}`}
                name="feedUrl"
                defaultValue={dv("feedUrl", program?.feedUrl)}
                placeholder="https://…/datafeed.csv"
              />
            </RowField>
            <RowField
              label="Feed note"
              htmlFor={`feedNote-${program?.id ?? "new"}`}
              error={err.feedNote}
            >
              <Input
                id={`feedNote-${program?.id ?? "new"}`}
                name="feedNote"
                defaultValue={dv("feedNote", program?.feedNote)}
                placeholder="CSV daily, SKU + price + stock"
              />
            </RowField>
            <RowField label="Adapter">
              <label className={checkLabelClasses}>
                <input
                  type="checkbox"
                  name="adapterImplemented"
                  defaultChecked={
                    v
                      ? str(v.adapterImplemented) === "on"
                      : (program?.adapterImplemented ?? false)
                  }
                  className="size-4 accent-gold"
                />
                Adapter shipped in lib/configurator/price-feeds.ts
              </label>
            </RowField>
            <RowField
              label="Notes"
              htmlFor={`notes-${program?.id ?? "new"}`}
              error={err.notes}
            >
              <Textarea
                id={`notes-${program?.id ?? "new"}`}
                name="notes"
                rows={3}
                defaultValue={dv("notes", program?.notes)}
                placeholder="Anything the next person (or agent) needs to know."
              />
            </RowField>
            {program && (program.appliedAt || program.approvedAt) && (
              <RowField label="Milestones">
                <p className="text-xs text-muted-foreground">
                  {program.appliedAt ? `Applied ${fmtDate(program.appliedAt)}` : ""}
                  {program.appliedAt && program.approvedAt ? " · " : ""}
                  {program.approvedAt ? `Approved ${fmtDate(program.approvedAt)}` : ""}
                </p>
              </RowField>
            )}
          </div>
        </div>
      </Expand>

      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
      {state.ok && !isCreate && <SuccessBanner>Program saved.</SuccessBanner>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButtonClasses}>
          {pending ? "Saving…" : program ? "Save program" : "Create program"}
        </button>
        <button type="button" onClick={onDone} className={smallButtonClasses}>
          Cancel
        </button>
        {program && <DeleteProgramButton />}
      </div>
    </form>
  );
}

/**
 * Two-step delete. Rendered INSIDE the edit form (no nested <form> — that's
 * invalid HTML): the armed click submits the surrounding form to the delete
 * action via formAction, and deleteProgram only reads the programId hidden
 * field the form already carries.
 */
function DeleteProgramButton() {
  const [state, formAction, pending] = useActionState(deleteProgram, initialState);
  const [armed, setArmed] = useState(false);

  // Auto-disarm if the admin walks away (same as the catalog bulk bar).
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <div className="ml-auto flex items-center gap-3">
      {state.error && (
        <span className="text-xs text-destructive">{state.error}</span>
      )}
      <button
        type={armed ? "submit" : "button"}
        formAction={armed ? formAction : undefined}
        onClick={() => {
          if (!armed) setArmed(true);
        }}
        disabled={pending}
        className={dangerButtonClasses}
      >
        {pending ? "Deleting…" : armed ? "Confirm delete" : "Delete"}
      </button>
    </div>
  );
}
