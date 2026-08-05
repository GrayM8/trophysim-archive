/**
 * Seed example content so /guides and /builds aren't empty at launch:
 *   - three curated guide builds + guide rows, one per lib/tiers.ts tier
 *   - three published community-style builds for the Completed Builds gallery
 *
 * Idempotent: builds and guides upsert on their unique slug indexes with
 * FIXED slugs, so re-running updates in place instead of duplicating.
 * `publishedAt` is preserved on conflict so publish dates never churn.
 * Every seeded build carries source = "seed-examples" for identification.
 *
 * Safety: each parts list is run through evaluateBuild() against the live
 * catalog before any write — the script throws and inserts NOTHING if any
 * list evaluates "incompatible".
 *
 * Usage: npm run db:seed-examples
 *        (tsx --env-file=.env.local scripts/seed-examples.ts)
 */
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { builds, guides, products, type Product } from "@/lib/db/schema";
import { evaluateBuild } from "@/lib/configurator/rules";
import { tiers } from "@/lib/tiers";
import type { BuildItem } from "@/lib/configurator/types";

/** Marker written to builds.source — identifies rows created by this script. */
const SOURCE = "seed-examples";

/* ------------------------------------------------------------------ */
/* Build definitions                                                  */
/* ------------------------------------------------------------------ */

/**
 * Build slugs must satisfy the app's BUILD_SLUG regex (^[a-z0-9]{4,20}$ —
 * no hyphens) or voting/publishing actions reject them. Real saved builds
 * use 16-char nanoids, so these shorter fixed slugs can never collide.
 */
type BuildSeed = {
  slug: string;
  name: string;
  description: string | null;
  /** Publish to the Completed Builds gallery (guide builds stay unlisted). */
  publish: boolean;
  partSlugs: string[];
};

const GUIDE_BUILDS: BuildSeed[] = [
  {
    slug: "guidepremium",
    name: "The Trophy Premium Build",
    description: null,
    publish: false,
    partSlugs: [
      "fanatec-csl-dd",
      "fanatec-csl-elite-steering-wheel-wrc",
      "fanatec-csl-elite-pedals-v2",
      "playseat-trophy",
      "samsung-odyssey-g9-49",
    ],
  },
  {
    slug: "guidemax",
    name: "The Trophy Max Build",
    description: null,
    publish: false,
    partSlugs: [
      "moza-r9",
      "moza-cs-v2p",
      "moza-crp2",
      "sim-lab-gt1-evo",
      "sim-lab-speed-1",
      "samsung-odyssey-g7-32",
      "sim-lab-triple-monitor-mount",
    ],
  },
  {
    slug: "guideultra",
    name: "The Trophy Ultra Build",
    description: null,
    publish: false,
    partSlugs: [
      "simagic-alpha-u",
      "simagic-fx-pro",
      "heusinkveld-sim-pedals-ultimate-plus",
      "sim-lab-p1-x-pro",
      "sim-lab-speed-1",
      "samsung-odyssey-g7-32",
      "sim-lab-triple-monitor-mount",
      "moza-hgp",
      "moza-hbp",
      "buttkicker-gamer-plus",
    ],
  },
];

const COMMUNITY_BUILDS: BuildSeed[] = [
  {
    slug: "gt7livingroom",
    name: "GT7 Living-Room Rig",
    description:
      "GT DD Pro with the Formula V2.5 and load-cell pedals, wired to a PS5 and a 65-inch OLED. Console sim racing that doesn't take over the house.",
    publish: true,
    partSlugs: [
      "fanatec-gt-dd-pro",
      "fanatec-clubsport-steering-wheel-formula-v2-5",
      "fanatec-csl-elite-pedals-v2",
      "playseat-trophy",
      "lg-c3-oled-65",
      "sony-playstation-5",
    ],
  },
  {
    slug: "mozastarter",
    name: "First Direct Drive",
    description:
      "MOZA R5 with SR-P load-cell pedals and a 1440p IPS on an F-GT frame. Everything a first direct-drive rig needs, nothing it doesn't.",
    publish: true,
    partSlugs: [
      "moza-r5",
      "moza-es",
      "moza-sr-p",
      "next-level-racing-f-gt",
      "lg-ultragear-27gp850",
    ],
  },
  {
    slug: "alphairacing",
    name: "Alpha iRacing Ultrawide",
    description:
      "Simagic Alpha and GT1 wheel on a Trak Racer TR8 Pro, with P1000 pedals, an H-pattern for the road cars, and a 49-inch G9 up front. Built for long iRacing stints.",
    publish: true,
    partSlugs: [
      "simagic-alpha",
      "simagic-gt1",
      "simagic-p1000",
      "trak-racer-tr8-pro",
      "gt-omega-rs9",
      "samsung-odyssey-g9-49",
      "thrustmaster-th8s",
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Guide definitions                                                  */
/* ------------------------------------------------------------------ */

/** Look a tier up by exact name so guide labels can never drift from lib/tiers.ts. */
function tierName(name: string): string {
  const tier = tiers.find((t) => t.name === name);
  if (!tier) {
    throw new Error(
      `Tier "${name}" not found in lib/tiers.ts — guide labels must match exactly.`,
    );
  }
  return tier.name;
}

type GuideSeed = {
  slug: string;
  title: string;
  tier: string;
  blurb: string;
  buildSlug: string;
  sortOrder: number;
};

const GUIDE_SEEDS: GuideSeed[] = [
  {
    slug: "trophy-premium-build",
    title: "The Trophy Premium Build",
    tier: tierName("Trophy Premium"),
    blurb:
      "Direct drive without the flagship price. A Fanatec CSL DD with load-cell braking and a 49-inch ultrawide on Playseat's Trophy cockpit — recognizable hardware that feels a class above its cost. The same spec we install for gyms, offices, and first serious rigs.",
    buildSlug: "guidepremium",
    sortOrder: 0,
  },
  {
    slug: "trophy-max-build",
    title: "The Trophy Max Build",
    tier: tierName("Trophy Max"),
    blurb:
      "The commercial standard. MOZA's R9 and CRP2 pedals on a Sim-Lab GT1 Evo with triple-ready mounting — strong, consistent hardware everywhere it counts. Premium to anyone who sits in it.",
    buildSlug: "guidemax",
    sortOrder: 1,
  },
  {
    slug: "trophy-ultra-build",
    title: "The Trophy Ultra Build",
    tier: tierName("Trophy Ultra"),
    blurb:
      "No compromises. Simagic's 23 Nm Alpha U, Heusinkveld Ultimate+ hydraulic braking, and a P1-X Pro chassis with tactile feedback built in — best-in-class in every slot. The centrepiece spec for flagship venues and showrooms.",
    buildSlug: "guideultra",
    sortOrder: 2,
  },
];

/* ------------------------------------------------------------------ */
/* Seed                                                               */
/* ------------------------------------------------------------------ */

async function counts() {
  const [buildRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(builds);
  const [guideRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(guides);
  return { builds: buildRow.n, guides: guideRow.n };
}

async function main() {
  const ALL_BUILDS = [...GUIDE_BUILDS, ...COMMUNITY_BUILDS];

  // Full catalog — for product lookup and adapter-aware evaluation.
  const catalog: Product[] = await db.query.products.findMany({
    where: eq(products.status, "active"),
  });
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));

  // Resolve + verify every parts list BEFORE any write.
  const resolved = ALL_BUILDS.map((seed) => {
    const parts = seed.partSlugs.map((slug) => {
      const p = bySlug.get(slug);
      if (!p) throw new Error(`[${seed.slug}] product not in catalog: ${slug}`);
      return p;
    });
    const { verdicts, platforms } = evaluateBuild(parts, catalog);
    console.log(
      `${seed.slug} (${parts.length} parts, platforms: ${platforms.join("/")})`,
    );
    for (const v of verdicts) console.log(`  [${v.level}] ${v.message}`);
    if (verdicts.length === 0) console.log("  clean — no verdicts");
    const bad = verdicts.filter((v) => v.level === "incompatible");
    if (bad.length > 0) {
      throw new Error(
        `[${seed.slug}] parts list is incompatible — refusing to seed:\n` +
          bad.map((v) => `  - ${v.message}`).join("\n"),
      );
    }
    const items: BuildItem[] = parts.map((p) => ({
      productId: p.id,
      quantity: 1,
    }));
    return { seed, items };
  });

  const before = await counts();

  // Builds — upsert on the unique slug index. publishedAt is COALESCEd so an
  // existing publish date survives re-runs; only rows we created (fixed
  // slugs, source marker) can ever match.
  await db
    .insert(builds)
    .values(
      resolved.map(({ seed, items }) => ({
        id: `build_${seed.slug}`,
        slug: seed.slug,
        name: seed.name,
        items,
        source: SOURCE,
        userId: null,
        description: seed.description,
        publishedAt: seed.publish ? new Date() : null,
      })),
    )
    .onConflictDoUpdate({
      target: builds.slug,
      set: {
        name: sql`excluded.name`,
        items: sql`excluded.items`,
        source: sql`excluded.source`,
        description: sql`excluded.description`,
        publishedAt: sql`coalesce(${builds.publishedAt}, excluded.published_at)`,
      },
    });

  // Guides — reference the builds we just upserted, by slug at runtime.
  const buildRows = await db
    .select({ id: builds.id, slug: builds.slug })
    .from(builds)
    .where(inArray(builds.slug, GUIDE_SEEDS.map((g) => g.buildSlug)));
  const buildIdBySlug = new Map(buildRows.map((b) => [b.slug, b.id]));

  await db
    .insert(guides)
    .values(
      GUIDE_SEEDS.map((g) => {
        const buildId = buildIdBySlug.get(g.buildSlug);
        if (!buildId) throw new Error(`Guide build missing: ${g.buildSlug}`);
        return {
          id: `guide_${g.slug}`,
          slug: g.slug,
          title: g.title,
          tier: g.tier,
          blurb: g.blurb,
          buildId,
          sortOrder: g.sortOrder,
          published: true,
        };
      }),
    )
    .onConflictDoUpdate({
      target: guides.slug,
      set: {
        title: sql`excluded.title`,
        tier: sql`excluded.tier`,
        blurb: sql`excluded.blurb`,
        buildId: sql`excluded.build_id`,
        sortOrder: sql`excluded.sort_order`,
        published: sql`excluded.published`,
        updatedAt: sql`now()`,
      },
    });

  const after = await counts();

  console.log("\nSeed complete.");
  console.log(`  builds: ${before.builds} -> ${after.builds}`);
  console.log(`  guides: ${before.guides} -> ${after.guides}`);
  console.log(
    `  guide builds:     ${GUIDE_BUILDS.map((b) => b.slug).join(", ")}`,
  );
  console.log(
    `  community builds: ${COMMUNITY_BUILDS.map((b) => b.slug).join(", ")}`,
  );
  console.log(`  guides:           ${GUIDE_SEEDS.map((g) => g.slug).join(", ")}`);

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
