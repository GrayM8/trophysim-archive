/**
 * One-off: apply agent-verified manufacturer prices for unambiguous
 * same-product cases (no hardware revision or discontinuation involved).
 * Revision/discontinued SKUs are deliberately excluded — founders decide
 * those in the admin (see TODO.md catalog freshness pass).
 */
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const CORRECTIONS: Record<string, number> = {
  // Simagic — line-wide price cuts (verified on simagic.com store)
  "simagic-gt-neo": 28900,
  "simagic-alpha-mini": 39900,
  "simagic-alpha": 64900,
  "simagic-alpha-u": 89900,
  "simagic-gt1": 30900,
  "simagic-p1000": 46900,
  // MOZA — current regular prices (us.mozaracing.com)
  "moza-cs-v2p": 27900,
  "moza-ks": 27900,
  "moza-crp2": 39900,
  "moza-hgp": 14900,
  "moza-universal-hub": 5900,
  // Fanatec — current listings (fanatec.com US)
  "fanatec-gt-dd-pro": 59999,
  "fanatec-gt-dd-extreme": 121999,
  "fanatec-clubsport-dd-plus": 89999,
  "fanatec-csl-elite-steering-wheel-wrc": 26999,
  "fanatec-csl-elite-pedals-v2": 32999,
  "fanatec-clubsport-pedals-v3": 42999,
  "fanatec-clubsport-shifter-sq-v1-5": 29999,
  "fanatec-clubsport-usb-adapter": 2999,
  // Logitech / Thrustmaster / misc (official US pages)
  "logitech-g923-ps": 34999,
  "logitech-g923-xbox": 34999,
  "logitech-g-pro-racing-wheel-ps": 119999,
  "logitech-g-pro-racing-wheel-xbox": 119999,
  "logitech-g-pro-pedals": 29999,
  "logitech-driving-force-shifter": 5999,
  "thrustmaster-th8s": 7999,
  "pxn-cb1": 9999,
  "dayton-audio-bst-1": 7799,
  "buttkicker-gamer-plus": 27995,
  // Rig brands (manufacturer US stores)
  "sim-lab-gt1-evo": 48800,
  "next-level-racing-f-gt": 59900,
  "next-level-racing-f-gt-elite": 99900,
  "next-level-racing-free-standing-monitor-stand": 19900,
  "next-level-racing-motion-platform-v3": 299900,
  // Consoles / VR — official 2025/26 price increases
  "sony-playstation-5": 64900,
  "meta-quest-3": 59999,
  "meta-quest-3s": 34999,
};

async function main() {
  let updated = 0;
  for (const [slug, msrpCents] of Object.entries(CORRECTIONS)) {
    const result = await db
      .update(schema.products)
      .set({ msrpCents, updatedAt: new Date() })
      .where(eq(schema.products.slug, slug))
      .returning({ slug: schema.products.slug });
    if (result.length > 0) updated++;
    else console.warn(`missing slug: ${slug}`);
  }
  console.log(`Updated ${updated}/${Object.keys(CORRECTIONS).length} prices.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
