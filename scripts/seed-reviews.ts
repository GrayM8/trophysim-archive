/**
 * Seed staff part reviews from a "TrophySim" team account so the Builder's
 * review layout on /builds/[slug] has real content:
 *   1. ensure ONE team user (name "TrophySim", team@trophysim.com,
 *      role "user", emailVerified, handle "trophysim-team")
 *   2. reassign the three seed-examples GALLERY builds (gt7livingroom,
 *      mozastarter, alphairacing) to that user — only rows carrying
 *      source = "seed-examples", never anyone else's builds
 *   3. upsert short installer-voice reviews on parts in those builds
 *
 * The copy is deliberately staff/installer notes ("we've installed…"), not
 * fake customer reviews.
 *
 * Idempotent: the user upserts by email, the handle is claimed only if free,
 * reviews upsert on the (product_id, user_id) unique index. Re-running
 * changes nothing but updated_at.
 *
 * Usage: npm run db:seed-reviews
 *        (tsx --env-file=.env.local scripts/seed-reviews.ts)
 */
import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/** Marker written by scripts/seed-examples.ts — the only builds we touch. */
const SOURCE = "seed-examples";
/** The three published gallery builds from seed-examples (guide builds stay anonymous). */
const GALLERY_SLUGS = ["gt7livingroom", "mozastarter", "alphairacing"];

const TEAM_EMAIL = "team@trophysim.com";
const TEAM_NAME = "TrophySim";
/**
 * Passes lib/account-actions.ts rules: matches the username regex, and the
 * RESERVED set is exact-match ("trophysim" and "team" are reserved, but
 * "trophysim-team" is not in the set).
 */
const TEAM_USERNAME = "trophysim-team";

/** Parts drawn from the three gallery builds above. Ratings vary 4–5. */
const REVIEW_SEEDS: { productSlug: string; rating: number; body: string }[] = [
  {
    // gt7livingroom
    productSlug: "fanatec-gt-dd-pro",
    rating: 5,
    body: "The default base for our PlayStation installs — console licensing sorted, and 8 Nm with the boost kit is plenty for a living-room rig. Years of installs, zero comebacks.",
  },
  {
    // gt7livingroom
    productSlug: "fanatec-csl-elite-pedals-v2",
    rating: 4,
    body: "Dependable load-cell set we fit on most console builds. The brake wants a firmer elastomer stack for heavier drivers — a five-minute change that makes it punch above its price.",
  },
  {
    // mozastarter
    productSlug: "moza-r5",
    rating: 5,
    body: "Our go-to first direct drive. Compact, quiet, and MOZA's software has matured to the point we no longer keep a workaround list for it.",
  },
  {
    // mozastarter
    productSlug: "moza-sr-p",
    rating: 4,
    body: "We've fitted these to a dozen starter rigs; the load-cell brake is the real thing at this price. The throttle spring is light out of the box — we usually swap in the firmer one.",
  },
  {
    // alphairacing
    productSlug: "simagic-alpha",
    rating: 5,
    body: "Torque delivery is superb and the quick release is the best in its bracket. Alphas we installed two years ago are still on daily duty without a recalibration.",
  },
  {
    // alphairacing
    productSlug: "trak-racer-tr8-pro",
    rating: 4,
    body: "Stiff enough that a 15 Nm base doesn't flex it, and the finish is excellent. Budget a full afternoon for assembly — the hardware count is no joke.",
  },
];

/** Create-or-find the team user (create-admin.ts pattern, but role "user"). */
async function ensureTeamUser(): Promise<string> {
  let teamUser = await db.query.user.findFirst({
    where: eq(schema.user.email, TEAM_EMAIL),
  });

  if (!teamUser) {
    const seedAuth = betterAuth({
      database: drizzleAdapter(db, { provider: "pg", schema }),
      secret: process.env.BETTER_AUTH_SECRET,
      emailAndPassword: { enabled: true },
    });
    // Throwaway random password — nobody signs in as the team account.
    await seedAuth.api.signUpEmail({
      body: {
        email: TEAM_EMAIL,
        password: randomBytes(24).toString("base64url"),
        name: TEAM_NAME,
      },
    });
    teamUser = await db.query.user.findFirst({
      where: eq(schema.user.email, TEAM_EMAIL),
    });
    if (!teamUser) throw new Error("Team user creation failed.");
    console.log(`Team user created: ${TEAM_EMAIL} (${teamUser.id})`);
  } else {
    console.log(`Team user exists: ${TEAM_EMAIL} (${teamUser.id})`);
  }

  await db
    .update(schema.user)
    .set({ role: "user", emailVerified: true, name: TEAM_NAME })
    .where(eq(schema.user.id, teamUser.id));

  // Claim the handle only if this user has none and nobody else holds it.
  if (!teamUser.username) {
    const holder = await db.query.user.findFirst({
      where: eq(schema.user.username, TEAM_USERNAME),
    });
    if (!holder) {
      await db
        .update(schema.user)
        .set({ username: TEAM_USERNAME })
        .where(eq(schema.user.id, teamUser.id));
      console.log(`Handle claimed: ${TEAM_USERNAME}`);
    } else if (holder.id !== teamUser.id) {
      console.log(
        `Handle "${TEAM_USERNAME}" is held by another account — leaving username null.`,
      );
    }
  }

  return teamUser.id;
}

async function main() {
  const teamId = await ensureTeamUser();

  // Reassign ONLY the seed-examples gallery builds to the team user.
  const reassigned = await db
    .update(schema.builds)
    .set({ userId: teamId })
    .where(
      and(
        eq(schema.builds.source, SOURCE),
        inArray(schema.builds.slug, GALLERY_SLUGS),
      ),
    )
    .returning({ slug: schema.builds.slug });
  console.log(
    `Builds assigned to team user: ${reassigned.map((b) => b.slug).join(", ")}`,
  );

  // Resolve products — fail loudly before writing if a slug is missing.
  const productRows = await db.query.products.findMany({
    where: inArray(
      schema.products.slug,
      REVIEW_SEEDS.map((r) => r.productSlug),
    ),
  });
  const bySlug = new Map(productRows.map((p) => [p.slug, p]));

  const values = REVIEW_SEEDS.map((r) => {
    const product = bySlug.get(r.productSlug);
    if (!product) {
      throw new Error(`Product not in catalog: ${r.productSlug}`);
    }
    return {
      // Deterministic id for fresh inserts; the real dedupe key is the
      // (product_id, user_id) unique index below.
      id: `rev_seed_${r.productSlug.replace(/[^a-z0-9]/g, "")}`,
      productId: product.id,
      userId: teamId,
      rating: r.rating,
      body: r.body,
    };
  });

  await db
    .insert(schema.reviews)
    .values(values)
    .onConflictDoUpdate({
      target: [schema.reviews.productId, schema.reviews.userId],
      set: {
        rating: sql`excluded.rating`,
        body: sql`excluded.body`,
        updatedAt: sql`now()`,
      },
    });

  // Verify with fresh queries.
  const [reviewCount] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.reviews)
    .where(eq(schema.reviews.userId, teamId));
  const buildRows = await db
    .select({ slug: schema.builds.slug, userId: schema.builds.userId })
    .from(schema.builds)
    .where(inArray(schema.builds.slug, GALLERY_SLUGS));

  console.log("\nSeed complete.");
  console.log(`  team reviews in db: ${reviewCount.n}`);
  for (const b of buildRows) {
    console.log(
      `  ${b.slug}: userId ${b.userId === teamId ? "= team user ✓" : `MISMATCH (${b.userId})`}`,
    );
  }

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
