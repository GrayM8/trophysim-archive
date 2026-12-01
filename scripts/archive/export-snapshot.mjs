/**
 * One-time export of the public catalog into data/archive/*.json — the data
 * source for the static archived demo, which runs without a database.
 *
 *   node --env-file=<path to .env.local> scripts/archive/export-snapshot.mjs
 *
 * READ ONLY: everything runs inside `BEGIN READ ONLY` and ends in ROLLBACK.
 *
 * What is exported (public catalog content only):
 *   - categories (with specFields), brands
 *   - ACTIVE products only (drafts never left the admin)
 *   - offers on those products (the table was empty at snapshot time)
 *   - builds that are published OR referenced by a guide (unpublished
 *     user-owned drafts and anonymous share links are skipped)
 *   - guides, build photos for exported builds
 *   - reviews on exported products, with the author reduced to display
 *     name + username and an opaque per-snapshot id
 *   - price history, reduced to best (lowest in-stock) price per UTC day per
 *     product, run-length encoded — exactly what the charts render
 *
 * Never exported: user emails or ids, sessions, accounts, verification,
 * price_alerts, leads, affiliate_programs, cron_runs, reports, comments,
 * votes (only per-build aggregate counts).
 *
 * Product/category image URLs are exported as-is; scripts/archive/
 * mirror-images.mjs then copies them into public/ and rewrites the paths.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const OUT_DIR = join(process.cwd(), "data", "archive");

const url = process.env.DATABASE_URL?.replace(
  /sslmode=(prefer|require|verify-ca)\b/,
  "sslmode=verify-full",
);
if (!url) {
  console.error("DATABASE_URL is not set (pass --env-file).");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query("BEGIN READ ONLY");

const iso = (d) => (d ? new Date(d).toISOString() : null);
const dayOf = (d) => new Date(d).toISOString().slice(0, 10);
const DAY_MS = 86_400_000;

try {
  const rows = async (sql, params = []) => (await client.query(sql, params)).rows;

  const categories = (
    await rows(
      `select id, name, singular, description, sort_order, required, multi,
              image_url, spec_fields
         from categories order by sort_order, id`,
    )
  ).map((c) => ({
    id: c.id,
    name: c.name,
    singular: c.singular,
    description: c.description,
    sortOrder: c.sort_order,
    required: c.required,
    multi: c.multi,
    imageUrl: c.image_url,
    specFields: c.spec_fields,
  }));

  const products = (
    await rows(
      `select id, num_id, slug, category_id, brand_id, name, status, msrp_cents,
              image_url, description, platforms, specs, specs_unavailable,
              created_at, updated_at
         from products where status = 'active' order by num_id`,
    )
  ).map((p) => ({
    id: p.id,
    numId: p.num_id,
    slug: p.slug,
    categoryId: p.category_id,
    brandId: p.brand_id,
    name: p.name,
    status: p.status,
    msrpCents: p.msrp_cents,
    imageUrl: p.image_url,
    description: p.description,
    platforms: p.platforms,
    specs: p.specs,
    specsUnavailable: p.specs_unavailable,
    createdAt: iso(p.created_at),
    updatedAt: iso(p.updated_at),
  }));
  const productIds = products.map((p) => p.id);

  const brandIds = [...new Set(products.map((p) => p.brandId))];
  const brands = (
    await rows(
      `select id, name, website_url from brands where id = any($1) order by name`,
      [brandIds],
    )
  ).map((b) => ({ id: b.id, name: b.name, websiteUrl: b.website_url }));

  const offers = (
    await rows(
      `select id, product_id, vendor, url, price_cents, in_stock, last_checked_at
         from offers where product_id = any($1) order by price_cents`,
      [productIds],
    )
  ).map((o) => ({
    id: o.id,
    productId: o.product_id,
    vendor: o.vendor,
    url: o.url,
    priceCents: o.price_cents,
    inStock: o.in_stock,
    lastCheckedAt: iso(o.last_checked_at),
  }));

  // ---- Users: opaque ids + public display fields only ---------------------
  const pseudo = new Map(); // real user id -> opaque id
  const people = new Map(); // opaque id -> { name, username }
  const userRows = await rows(
    `select id, name, username from "user"
      where id in (select user_id from reviews where product_id = any($1))
         or id in (select user_id from builds
                    where published_at is not null
                       or id in (select build_id from guides))
      order by created_at`,
    [productIds],
  );
  for (const u of userRows) {
    const opaque = `user_${pseudo.size + 1}`;
    pseudo.set(u.id, opaque);
    people.set(opaque, { name: u.name, username: u.username });
  }
  const anonymize = (id) => (id ? (pseudo.get(id) ?? null) : null);
  const nameOf = (opaque) => (opaque ? (people.get(opaque)?.name ?? null) : null);
  const usernameOf = (opaque) =>
    opaque ? (people.get(opaque)?.username ?? null) : null;

  // ---- Builds + guides -----------------------------------------------------
  const buildRows = await rows(
    `select b.id, b.slug, b.name, b.items, b.source, b.user_id, b.description,
            b.published_at, b.created_at,
            (select count(*)::int from build_votes v where v.build_id = b.id) as vote_count
       from builds b
      where b.published_at is not null
         or b.id in (select build_id from guides)
      order by b.created_at`,
  );
  const builds = buildRows.map((b) => {
    const userId = anonymize(b.user_id);
    return {
      id: b.id,
      slug: b.slug,
      name: b.name,
      items: b.items,
      source: b.source,
      userId,
      userName: nameOf(userId),
      userUsername: usernameOf(userId),
      description: b.description,
      publishedAt: iso(b.published_at),
      createdAt: iso(b.created_at),
      voteCount: b.vote_count,
    };
  });
  const buildIds = builds.map((b) => b.id);

  const guides = (
    await rows(
      `select id, slug, title, tier, blurb, build_id, sort_order, published,
              created_at, updated_at
         from guides where build_id = any($1) order by sort_order, created_at`,
      [buildIds],
    )
  ).map((g) => ({
    id: g.id,
    slug: g.slug,
    title: g.title,
    tier: g.tier,
    blurb: g.blurb,
    buildId: g.build_id,
    sortOrder: g.sort_order,
    published: g.published,
    createdAt: iso(g.created_at),
    updatedAt: iso(g.updated_at),
  }));

  const buildPhotos = (
    await rows(
      `select id, build_id, url, created_at from build_photos
        where build_id = any($1) order by created_at`,
      [buildIds],
    )
  ).map((p) => ({
    id: p.id,
    buildId: p.build_id,
    url: p.url,
    createdAt: iso(p.created_at),
  }));

  // ---- Reviews -------------------------------------------------------------
  const reviews = (
    await rows(
      `select id, product_id, user_id, rating, body, created_at, updated_at
         from reviews where product_id = any($1) order by created_at desc`,
      [productIds],
    )
  ).map((r) => {
    const userId = anonymize(r.user_id);
    return {
      id: r.id,
      productId: r.product_id,
      userId,
      userName: nameOf(userId),
      userUsername: usernameOf(userId),
      rating: r.rating,
      body: r.body,
      createdAt: iso(r.created_at),
      updatedAt: iso(r.updated_at),
    };
  });

  // ---- Price history: best in-stock price per UTC day, run-length encoded --
  const dailyRows = await rows(
    `select product_id,
            to_char(captured_at at time zone 'UTC', 'YYYY-MM-DD') as day,
            min(price_cents)::int as cents
       from price_points
      where in_stock and product_id = any($1)
      group by 1, 2
      order by 1, 2`,
    [productIds],
  );
  const [{ max_at: maxAt }] = await rows(
    `select max(captured_at) as max_at from price_points`,
  );
  const allDays = dailyRows.map((r) => r.day).sort();
  const epoch = allDays[0];
  const epochMs = Date.parse(`${epoch}T00:00:00Z`);
  const offsetOf = (day) => Math.round((Date.parse(`${day}T00:00:00Z`) - epochMs) / DAY_MS);

  /** productId -> [[startOffset, runLength, cents], ...] */
  const series = {};
  for (const r of dailyRows) {
    const runs = (series[r.product_id] ??= []);
    const off = offsetOf(r.day);
    const last = runs[runs.length - 1];
    if (last && last[0] + last[1] === off && last[2] === r.cents) last[1]++;
    else runs.push([off, 1, r.cents]);
  }

  const snapshotAt = iso(maxAt);
  const meta = {
    snapshotAt,
    snapshotDay: dayOf(maxAt),
    exportedAt: new Date().toISOString(),
    counts: {
      categories: categories.length,
      brands: brands.length,
      products: products.length,
      offers: offers.length,
      builds: builds.length,
      guides: guides.length,
      buildPhotos: buildPhotos.length,
      reviews: reviews.length,
      priceDays: dailyRows.length,
      priceRuns: Object.values(series).reduce((n, r) => n + r.length, 0),
    },
  };

  mkdirSync(OUT_DIR, { recursive: true });
  const write = (name, data) => {
    const file = join(OUT_DIR, name);
    writeFileSync(file, `${JSON.stringify(data, null, 1)}\n`);
    console.log(`wrote ${file}`);
  };
  write("meta.json", meta);
  write("catalog.json", { categories, brands, products, offers });
  write("builds.json", { builds, guides, buildPhotos });
  write("reviews.json", { reviews });
  write("price-history.json", {
    epoch,
    lastDay: allDays[allDays.length - 1],
    series,
  });
  console.log(meta);
} finally {
  await client.query("ROLLBACK");
  await client.end();
}
