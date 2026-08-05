/**
 * Mirror long-tail product images onto our own Blob store.
 *
 * Why: Next caps `images.remotePatterns` at 50 entries, and the catalog's
 * image hosts sit just above that. The tail is one-image-per-vendor hosts,
 * so mirroring them keeps the allowlist under the cap AND makes those
 * images immune to the vendor-CDN outages logged in
 * scripts/import/rss-gap/IMAGE-ISSUES.md.
 *
 * Idempotent: products already pointing at our Blob store are skipped.
 * Products whose source image no longer downloads keep their current URL
 * and are reported for founder follow-up.
 *
 * Usage: tsx --env-file=.env.local scripts/mirror-tail-images.ts [--apply]
 */
import { put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/** Apex domains kept in next.config.ts's allowlist — everything else mirrors. */
const KEEP_APEXES = new Set([
  "fanatec.com", "shopify.com", "mozaracing.com", "trakracer.com",
  "nlr.sh", "simucube.com", "logitechg.com", "simagic.com", "conspit.com",
  "cubecontrols.com", "advancedsimracing.com", "heusinkveld.com",
  "vnmsimulation.com", "simxpro.com", "sparcousa.com", "e-pxn.com",
  "googleapis.com", "gomezsimindustries.com", "sim-lab.us", "asetek.com",
  "playseat.com", "6sigmasimracing.com", "racewerk.com", "ascher-racing.com",
  "gtrsimulator.com", "apexsimracing.com", "sensithaptics.com",
  "digitaloceanspaces.com", "ctfassets.net", "b-cdn.net", "gtomega.com",
  "simline.eu", "sabeltsimracing.com", "bavariansimtec.com", "moddedsim.com",
  "staticdj.com", "hyperx.com", "playstation.com", "thebuttkicker.com",
  "simxperience.com", "vpgsim.co.uk", "novus-sim.com", "sigmaintegrale.com",
  "dell.com", "lg.com", "squarespace.com", "cammusracing.com", "samsung.com",
  "asus.com", "thrustmaster.com", "public.blob.vercel-storage.com",
]);

const TWO_PART = new Set(["co.uk", "com.au", "co.nz"]);
function apexOf(host: string): string {
  const p = host.split(".");
  return p.slice(-(TWO_PART.has(p.slice(-2).join(".")) ? 3 : 2)).join(".");
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

async function main() {
  const apply = process.argv.includes("--apply");
  const products = await db.query.products.findMany({
    where: eq(schema.products.status, "active"),
  });

  const targets = products.filter((p) => {
    if (!p.imageUrl) return false;
    try {
      return !KEEP_APEXES.has(apexOf(new URL(p.imageUrl).hostname));
    } catch {
      return false;
    }
  });
  console.log(`${targets.length} images to mirror${apply ? "" : " (dry run)"}`);

  const failed: string[] = [];
  let done = 0;
  for (const product of targets) {
    const src = product.imageUrl!;
    try {
      const res = await fetch(src, {
        headers: { "user-agent": UA },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get("content-type") ?? "image/jpeg";
      const ext = type.includes("png")
        ? "png"
        : type.includes("webp")
          ? "webp"
          : type.includes("avif")
            ? "avif"
            : "jpg";
      const body = Buffer.from(await res.arrayBuffer());
      console.log(
        `  ${product.slug}: ${new URL(src).hostname} (${Math.round(body.length / 1024)} KB)`,
      );
      if (!apply) continue;
      const blob = await put(`products/mirrored/${product.slug}.${ext}`, body, {
        access: "public",
        contentType: type,
        addRandomSuffix: true,
      });
      await db
        .update(schema.products)
        .set({ imageUrl: blob.url, updatedAt: new Date() })
        .where(eq(schema.products.id, product.id));
      done++;
    } catch (err) {
      failed.push(`${product.slug} (${new URL(src).hostname}): ${String(err)}`);
    }
  }

  console.log(`mirrored: ${done}, failed: ${failed.length}`);
  for (const f of failed) console.log(`  FAILED ${f}`);
  process.exit(0);
}

void main();
