import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Inbox,
  SlidersHorizontal,
} from "lucide-react";
import {
  getActionQueue,
  getCatalogStats,
  getSpecCoverage,
  type QueueItem,
} from "@/lib/ops/action-queue";
import { getLastCronRun, getRecentLeads } from "@/lib/ops/queries";
import { UsagePanel } from "@/components/admin/usage-panel";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

function fmtDateTime(d: Date | null | undefined): string {
  if (!d) return "never";
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function hoursSince(d: Date | null | undefined): number | null {
  if (!d) return null;
  return (Date.now() - new Date(d).getTime()) / 3_600_000;
}

const toneClasses: Record<QueueItem["tone"], string> = {
  urgent: "border-gold/60 bg-gold/10 text-gold",
  review: "border-border text-foreground",
  info: "border-border/60 text-muted-foreground",
};

/** Section shell — keeps the page's rhythm consistent. */
function Panel({
  title,
  hint,
  children,
  id,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-28">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="label-spaced text-gold">{title}</h2>
        {hint && (
          <span className="text-xs text-muted-foreground">{hint}</span>
        )}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function AdminDashboardPage() {
  const [queue, stats, coverage, lastCron, leads] = await Promise.all([
    getActionQueue(),
    getCatalogStats(),
    getSpecCoverage(),
    getLastCronRun("price-sync"),
    getRecentLeads(10),
  ]);

  const cronAge = hoursSince(lastCron?.startedAt);
  // The cron runs nightly; anything past ~36h means it silently stopped.
  const cronStale = lastCron == null || (cronAge !== null && cronAge > 36);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight">
        Dashboard
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        What needs a decision, what the catalog looks like, and what it costs to
        run. Everything here is live — no cached snapshots.
      </p>

      {/* ---------------------------------------------------------------- */}
      {/* Needs a human — the reason this page exists                       */}
      {/* ---------------------------------------------------------------- */}
      <Panel
        title="Needs a human"
        hint={queue.length === 0 ? undefined : `${queue.length} open`}
      >
        {queue.length === 0 ? (
          <p className="flex items-center gap-2 rounded-sm border border-border/70 bg-card px-4 py-3 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-gold" />
            Nothing waiting. Queue is clear.
          </p>
        ) : (
          <ul className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
            {queue.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/40"
                >
                  <span
                    className={`inline-flex min-w-12 shrink-0 justify-center rounded-sm border px-2 py-1 font-display text-sm font-semibold ${toneClasses[item.tone]}`}
                  >
                    {item.count}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium group-hover:text-gold">
                      {item.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {item.why}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-gold" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* ---------------------------------------------------------------- */}
      {/* System health                                                     */}
      {/* ---------------------------------------------------------------- */}
      <Panel title="System health">
        <div className="grid gap-3 sm:grid-cols-2">
          <div
            className={`rounded-sm border bg-card p-4 ${cronStale ? "border-gold/60" : "border-border/70"}`}
          >
            <span className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {cronStale ? (
                <AlertTriangle className="size-3.5 text-gold" />
              ) : (
                <Clock className="size-3.5" />
              )}
              Nightly price sync
            </span>
            <p className="mt-2 text-sm font-medium">
              {lastCron
                ? `Last run ${fmtDateTime(lastCron.startedAt)} — ${lastCron.status}`
                : "No run recorded yet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {cronStale
                ? "A cron that stops running raises no error — nothing else would tell you."
                : `Completed in ${lastCron?.durationMs ?? "?"}ms.`}
            </p>
          </div>

          <div className="rounded-sm border border-border/70 bg-card p-4">
            <span className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
              <SlidersHorizontal className="size-3.5" />
              Catalog
            </span>
            <p className="mt-2 text-sm font-medium">
              {stats.active} active · {stats.draft} draft · {stats.brands} brands
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.offers} vendor offers · {stats.pricePoints.toLocaleString()}{" "}
              price points · {stats.users} accounts
            </p>
          </div>
        </div>
      </Panel>

      {/* ---------------------------------------------------------------- */}
      {/* Compatibility data quality                                        */}
      {/* ---------------------------------------------------------------- */}
      <Panel
        title="Compatibility data gaps"
        hint="specs the rules engine reads"
      >
        {coverage.length === 0 ? (
          <p className="rounded-sm border border-border/70 bg-card px-4 py-3 text-sm text-muted-foreground">
            Every category has full coverage of the spec keys the engine reads.
          </p>
        ) : (
          <>
            <p className="mb-3 max-w-3xl text-xs text-muted-foreground">
              A product missing one of these doesn&rsquo;t just look thin in the
              table — the compatibility checker silently can&rsquo;t reason about
              it, which is the one thing the builder is for.
            </p>
            <ul className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
              {coverage.map((c) => (
                <li
                  key={c.categoryId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
                >
                  <Link
                    href={`/admin/catalog?category=${c.categoryId}`}
                    className="text-sm font-medium hover:text-gold"
                  >
                    {c.categoryName}
                  </Link>
                  <span className="text-sm text-muted-foreground">
                    {c.incomplete} of {c.total} incomplete
                    {c.unavailableOnly > 0 && (
                      <span
                        className="ml-2 text-xs text-muted-foreground/70"
                        title="Researched — the manufacturer does not publish these. The engine still treats them as absent."
                      >
                        (+{c.unavailableOnly} unpublished)
                      </span>
                    )}
                  </span>
                  <span className="ml-auto font-mono text-xs text-muted-foreground/80">
                    {c.missingKeys.join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      {/* ---------------------------------------------------------------- */}
      {/* Leads                                                             */}
      {/* ---------------------------------------------------------------- */}
      <Panel title="Recent leads" id="leads">
        {leads.length === 0 ? (
          <p className="flex items-center gap-2 rounded-sm border border-border/70 bg-card px-4 py-3 text-sm text-muted-foreground">
            <Inbox className="size-4" />
            No leads captured yet. Submissions from{" "}
            <Link href="/contact" className="text-gold hover:underline">
              /contact
            </Link>{" "}
            land here from now on.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-border/50 text-left">
                  {["Received", "Name", "Budget", "Source", "Email sent"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {fmtDateTime(lead.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-medium">{lead.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {lead.email}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {lead.budget ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {lead.source || "direct"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {lead.emailSent ? (
                        <span className="text-muted-foreground">sent</span>
                      ) : lead.emailError ? (
                        <span className="text-gold">failed</span>
                      ) : (
                        <span className="text-muted-foreground/60">
                          not attempted
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* ---------------------------------------------------------------- */}
      {/* Usage & billing — vendor-reported, never estimated                */}
      {/* ---------------------------------------------------------------- */}
      <Panel title="Usage &amp; billing" id="usage">
        <UsagePanel />
      </Panel>

      {/* ---------------------------------------------------------------- */}
      {/* Community                                                         */}
      {/* ---------------------------------------------------------------- */}
      <Panel title="Community">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Published builds", value: stats.publishedBuilds, href: "/admin/builds" },
            { label: "Comments", value: stats.comments, href: "/builds" },
            { label: "Part reviews", value: stats.reviews, href: "/parts" },
          ].map((s) => (
            <Link
              key={s.label}
              href={s.href}
              className="rounded-sm border border-border/70 bg-card p-4 transition-colors hover:border-gold/60"
            >
              <span className="block text-xs uppercase tracking-[0.14em] text-muted-foreground">
                {s.label}
              </span>
              <span className="mt-1 block font-display text-2xl font-semibold">
                {s.value}
              </span>
            </Link>
          ))}
        </div>
      </Panel>

      <p className="mt-10 text-xs text-muted-foreground/70">
        {stats.active} active products across {stats.categories} categories.
      </p>
    </main>
  );
}
