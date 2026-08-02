import { NextResponse } from "next/server";
import { runFeedAdapters } from "@/lib/configurator/price-feeds";
import {
  checkPriceAlerts,
  snapshotAllPrices,
} from "@/lib/configurator/price-history";

export const maxDuration = 60;

/**
 * Nightly price sync (vercel.json cron). Order matters: pull fresh vendor
 * prices first, snapshot everything second, then fire alerts against the
 * freshest data. Protected by CRON_SECRET when set (Vercel sends it as a
 * bearer token automatically once the env var exists).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const feeds = await runFeedAdapters();
  const snapshot = await snapshotAllPrices();
  const alerts = await checkPriceAlerts();

  return NextResponse.json({
    ok: true,
    feeds,
    snapshot,
    alerts,
    at: new Date().toISOString(),
  });
}
