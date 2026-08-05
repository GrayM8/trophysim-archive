/**
 * Manual price snapshot — same logic the nightly cron runs.
 * Usage: npm run price:snapshot
 */
import { snapshotAllPrices } from "@/lib/configurator/price-history";

async function main() {
  const { recorded } = await snapshotAllPrices();
  console.log(`Recorded ${recorded} price point(s).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
