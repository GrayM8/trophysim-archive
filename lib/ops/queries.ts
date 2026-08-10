import { desc, eq, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db, schema } from "@/lib/db";
import type { CronRun, Lead } from "@/lib/db/schema";

/**
 * Operations queries — contact leads and cron bookkeeping.
 *
 * Server-side only (they open a DB connection); never import these from a
 * "use client" module. Both write helpers back paths that must survive them
 * failing: the contact form's email send and the nightly cron are the
 * load-bearing work, persistence is observability on top. Callers wrap these
 * in try/catch and report rather than propagate.
 */

/* ------------------------------------------------------------------ */
/* Leads                                                              */
/* ------------------------------------------------------------------ */

export type NewLead = {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  companyAddress?: string | null;
  audience?: string | null;
  budget?: string | null;
  message: string;
  /** `?source=` campaign tag (cota, configurator, guide-<slug>, …). */
  source?: string | null;
  /** Build slug attached via `?build=`. */
  buildSlug?: string | null;
  /** Deterministic parts-list code attached via `?list=`. */
  listCode?: string | null;
};

export async function createLead(input: NewLead): Promise<Lead> {
  const [row] = await db
    .insert(schema.leads)
    .values({
      id: `lead_${nanoid()}`,
      name: input.name,
      email: input.email,
      phone: input.phone || null,
      company: input.company || null,
      companyAddress: input.companyAddress || null,
      audience: input.audience || null,
      budget: input.budget || null,
      message: input.message,
      source: input.source || null,
      buildSlug: input.buildSlug || null,
      listCode: input.listCode || null,
    })
    .returning();
  return row;
}

/**
 * Record whether the notification email actually went out. `emailSent=false`
 * with a null `emailError` means the send was never attempted (Resend not
 * provisioned) — distinct from a send that failed.
 */
export async function markLeadEmail(
  leadId: string,
  outcome: { sent: boolean; error?: string | null },
): Promise<void> {
  await db
    .update(schema.leads)
    .set({
      emailSent: outcome.sent,
      emailError: outcome.sent ? null : (outcome.error ?? null),
      updatedAt: new Date(),
    })
    .where(eq(schema.leads.id, leadId));
}

/** Newest leads first — the dashboard's inbox view. */
export async function getRecentLeads(limit = 20): Promise<Lead[]> {
  return db.query.leads.findMany({
    orderBy: desc(schema.leads.createdAt),
    limit,
  });
}

/** Pipeline counts keyed by status (new / contacted / quoted / won / lost). */
export async function getLeadCounts(): Promise<Record<string, number>> {
  const rows = await db
    .select({
      status: schema.leads.status,
      count: sql<number>`count(*)::int`,
    })
    .from(schema.leads)
    .groupBy(schema.leads.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.count]));
}

/* ------------------------------------------------------------------ */
/* Cron runs                                                          */
/* ------------------------------------------------------------------ */

export type CronRunOutcome = {
  /** ok | error — "running" is only ever set by startCronRun. */
  status: "ok" | "error";
  durationMs?: number;
  /** Per-stage results as returned by the job. */
  result?: Record<string, unknown> | null;
  error?: string | null;
};

export async function startCronRun(job: string): Promise<CronRun> {
  const [row] = await db
    .insert(schema.cronRuns)
    .values({ id: `cron_${nanoid()}`, job, status: "running" })
    .returning();
  return row;
}

export async function finishCronRun(
  runId: string,
  outcome: CronRunOutcome,
): Promise<void> {
  await db
    .update(schema.cronRuns)
    .set({
      status: outcome.status,
      finishedAt: new Date(),
      durationMs: outcome.durationMs ?? null,
      result: outcome.result ?? null,
      error: outcome.error ?? null,
    })
    .where(eq(schema.cronRuns.id, runId));
}

/**
 * Most recent run for a job. A row stuck in "running", or a `startedAt` from
 * two days ago, is how a silently-dead cron becomes visible.
 */
export async function getLastCronRun(job: string): Promise<CronRun | undefined> {
  return db.query.cronRuns.findFirst({
    where: eq(schema.cronRuns.job, job),
    orderBy: desc(schema.cronRuns.startedAt),
  });
}

export async function getRecentCronRuns(
  job: string,
  limit = 10,
): Promise<CronRun[]> {
  return db.query.cronRuns.findMany({
    where: eq(schema.cronRuns.job, job),
    orderBy: desc(schema.cronRuns.startedAt),
    limit,
  });
}
