/**
 * Set each category's tile image (mega-menu) from a hand-picked
 * representative product's image. Skips categories whose chosen product has
 * no image yet; re-run any time after image updates.
 * Usage: tsx --env-file=.env.local scripts/set-category-images.ts
 */
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/** categoryId → representative product slug (prefer clean/transparent shots). */
const REPRESENTATIVES: Record<string, string> = {
  wheelbase: "moza-r12",
  wheel: "simagic-gt-neo",
  pedals: "fanatec-clubsport-pedals-v3",
  "pedal-addon": "fanatec-clubsport-v3-damper-kit",
  cockpit: "sim-lab-gt1-evo",
  seat: "sim-lab-speed-1",
  display: "samsung-odyssey-g9-49",
  "monitor-mount": "next-level-racing-free-standing-triple-monitor-stand",
  vr: "pimax-crystal-light",
  shifter: "thrustmaster-th8s",
  handbrake: "moza-hbp",
  "button-box": "pxn-cb1",
  haptics: "buttkicker-gamer-plus",
  motion: "next-level-racing-motion-platform-v3",
  compute: "sony-playstation-5",
  adapter: "fanatec-podium-hub",
  accessory: "sim-lab-keyboard-tray",
};

async function main() {
  let set = 0;
  for (const [categoryId, slug] of Object.entries(REPRESENTATIVES)) {
    const product = await db.query.products.findFirst({
      where: eq(schema.products.slug, slug),
      columns: { imageUrl: true },
    });
    if (!product?.imageUrl) {
      console.warn(`skip ${categoryId}: ${slug} has no image`);
      continue;
    }
    await db
      .update(schema.categories)
      .set({ imageUrl: product.imageUrl })
      .where(eq(schema.categories.id, categoryId));
    set++;
  }
  console.log(`Set ${set}/${Object.keys(REPRESENTATIVES).length} category images.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
