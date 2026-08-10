import { NextResponse } from "next/server";
import { runFeedAdapters } from "@/lib/configurator/price-feeds";
import {
  checkPriceAlerts,
  snapshotAllPrices,
} from "@/lib/configurator/price-history";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/configurator/catalog-cache";
import { reportError } from "@/lib/error-tracking";
import {
  finishCronRun,
  startCronRun,
  type CronRunOutcome,
} from "@/lib/ops/queries";

export const maxDuration = 60;

const JOB = "price-sync";

/**
 * Nightly price sync (vercel.json cron). Order matters: pull fresh vendor
 * prices first, snapshot everything second, then fire alerts against the
 * freshest data. Protected by CRON_SECRET when set (Vercel sends it as a
 * bearer token automatically once the env var exists).
 *
 * Every invocation writes a cron_runs row. A job that silently stops running
 * raises no error, so the only way to notice is to record that it ran — but
 * that bookkeeping is strictly observational and never fails the job.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const startedAt = Date.now();
  let runId: string | null = null;
  try {
    runId = (await startCronRun(JOB)).id;
  } catch (err) {
    console.error("[cron] price-sync: failed to record run start:", err);
  }

  // A nightly job that stops silently is invisible — every stage reports,
  // and a failure mid-run still returns what already succeeded.
  const stages: Record<string, unknown> = {};
  try {
    stages.feeds = await runFeedAdapters();
    // Feed adapters can rewrite offer prices — refresh /builder's cached
    // catalog so it never shows yesterday's numbers all day. (updateTag is
    // Server-Action-only; in a route handler revalidateTag needs a profile.)
    revalidateTag(CATALOG_TAG, "max");
    stages.snapshot = await snapshotAllPrices();
    stages.alerts = await checkPriceAlerts();
  } catch (err) {
    await recordFinish(runId, {
      status: "error",
      durationMs: Date.now() - startedAt,
      result: stages,
      error: err instanceof Error ? err.message : String(err),
    });
    await reportError(err, {
      scope: "cron",
      action: "price-sync",
      extra: { completedStages: Object.keys(stages) },
    });
    return NextResponse.json(
      { ok: false, ...stages, at: new Date().toISOString() },
      { status: 500 },
    );
  }

  await recordFinish(runId, {
    status: "ok",
    durationMs: Date.now() - startedAt,
    result: stages,
  });

  return NextResponse.json({
    ok: true,
    ...stages,
    at: new Date().toISOString(),
  });
}

/** Close out the cron_runs row. Bookkeeping must never fail the job. */
async function recordFinish(runId: string | null, outcome: CronRunOutcome) {
  if (!runId) return;
  try {
    await finishCronRun(runId, outcome);
  } catch (err) {
    console.error("[cron] price-sync: failed to record run result:", err);
  }
}
