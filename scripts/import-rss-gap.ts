/**
 * Import the researched "RSS gap" catalog data into the products table.
 *
 * Input: every scripts/import/rss-gap/chunk-*.json, shape
 *   { "products": [{ name, brand, categoryId, msrpCents, imageUrl,
 *                    platforms, specs, description, sourceUrl, status, notes }] }
 *
 * Rules this script holds to:
 *  - INSERT ONLY. A product whose slug already exists is skipped, never
 *    updated — the admin is the source of truth once a row exists.
 *  - Brands are inserted only when missing; existing brand rows are never
 *    touched (their name/website may have been curated).
 *  - Specs are validated against the category's specFields (canonical defs in
 *    lib/configurator/specs.ts). Invalid KEYS are dropped with a warning; the
 *    product is still imported. Dropping a REQUIRED key demotes it to draft.
 *  - `sourceUrl` and `notes` have no columns. Every draft product is written to
 *    scripts/import/rss-gap/REVIEW.md with its notes + source link so the
 *    founders can verify and flip it to active in the admin.
 *  - Idempotent: re-running inserts nothing (slug existence check) and
 *    regenerates the same REVIEW.md.
 *
 * Usage: npx tsx --env-file=.env.local scripts/import-rss-gap.ts [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { brands, products } from "@/lib/db/schema";
import { CATEGORY_DEFS } from "@/lib/configurator/specs";
import type { Platform, SpecField, SpecValues } from "@/lib/configurator/types";

type ProductRow = typeof products.$inferInsert;

const IMPORT_DIR = path.join(process.cwd(), "scripts", "import", "rss-gap");
const REVIEW_FILE = path.join(IMPORT_DIR, "REVIEW.md");
const DRY_RUN = process.argv.includes("--dry-run");

const PLATFORMS: Platform[] = ["pc", "ps", "xbox"];
const STATUSES = ["active", "draft"] as const;
/** Base slug length cap — collisions are resolved with a numeric suffix. */
const MAX_SLUG_LEN = 72;

/**
 * Research data spells a few brands more than one way. Map the variants onto
 * one canonical id so the catalog doesn't end up with "moza" AND "moza-racing".
 * Keyed by lowercased brand name.
 */
const BRAND_ALIASES: Record<string, { id: string; name: string }> = {
  moza: { id: "moza", name: "MOZA" },
  "moza racing": { id: "moza", name: "MOZA" },
  "advanced simracing": { id: "advanced-simracing", name: "Advanced SimRacing" },
  "advanced sim racing": { id: "advanced-simracing", name: "Advanced SimRacing" },
};

/** Hosts that are never a brand's home page. */
const NON_BRAND_HOSTS = new Set(["web.archive.org"]);

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function kebab(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[×✕]/g, "x")
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Trim to the cap on a hyphen boundary so slugs stay readable. */
function capSlug(slug: string): string {
  if (slug.length <= MAX_SLUG_LEN) return slug;
  const cut = slug.slice(0, MAX_SLUG_LEN);
  const lastDash = cut.lastIndexOf("-");
  return (lastDash > MAX_SLUG_LEN * 0.6 ? cut.slice(0, lastDash) : cut).replace(/-+$/, "");
}

/**
 * slug = kebab("<brand>-<name>"), except we don't repeat the brand when the
 * product name already leads with it (matches the existing catalog: "Fanatec
 * CSL Pedals" is `fanatec-csl-pedals`, not `fanatec-fanatec-csl-pedals`).
 */
function baseSlug(brandId: string, name: string): string {
  const n = kebab(name);
  const combined = n === brandId || n.startsWith(`${brandId}-`) ? n : `${brandId}-${n}`;
  return capSlug(combined);
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

function normalizeUrl(url: string | null): string {
  return (url ?? "").toLowerCase().replace(/\/+$/, "");
}

/* ------------------------------------------------------------------ */
/* Validation                                                         */
/* ------------------------------------------------------------------ */

type Raw = Record<string, unknown>;

type Prepared = {
  row: ProductRow;
  brandId: string;
  brandName: string;
  sourceUrl: string | null;
  notes: string | null;
  /** Human-readable reasons this record ended up as a draft. */
  draftReasons: string[];
  origin: string;
};

type Rejected = { name: string; brand: string; reason: string; origin: string; sourceUrl: string | null };

const CATEGORY_BY_ID = new Map(CATEGORY_DEFS.map((d) => [d.id, d]));

/** Coerce + validate a single spec value against its field definition. */
function coerceSpec(
  field: SpecField,
  value: unknown,
): { ok: true; value: SpecValues[string] } | { ok: false; why: string } {
  const options = field.options ?? [];

  switch (field.type) {
    case "text": {
      if (typeof value === "string" && value.trim()) return { ok: true, value: value.trim() };
      if (typeof value === "number" && Number.isFinite(value)) return { ok: true, value: String(value) };
      return { ok: false, why: `expected text, got ${JSON.stringify(value)}` };
    }
    case "number": {
      const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
      if (Number.isFinite(n)) return { ok: true, value: n };
      return { ok: false, why: `expected number, got ${JSON.stringify(value)}` };
    }
    case "boolean": {
      if (typeof value === "boolean") return { ok: true, value };
      if (value === "true") return { ok: true, value: true };
      if (value === "false") return { ok: true, value: false };
      return { ok: false, why: `expected boolean, got ${JSON.stringify(value)}` };
    }
    case "select": {
      if (typeof value === "string" && options.includes(value)) return { ok: true, value };
      return { ok: false, why: `${JSON.stringify(value)} not in [${options.join(", ")}]` };
    }
    case "multiselect": {
      const list = Array.isArray(value) ? value : [value];
      const kept = list.filter((v): v is string => typeof v === "string" && options.includes(v));
      if (kept.length) return { ok: true, value: kept };
      return { ok: false, why: `no valid options in ${JSON.stringify(value)}` };
    }
  }
}

function prepare(raw: Raw, origin: string): { ok: true; value: Prepared } | { ok: false; value: Rejected } {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const brandName = typeof raw.brand === "string" ? raw.brand.trim() : "";
  const categoryId = typeof raw.categoryId === "string" ? raw.categoryId : "";
  const sourceUrl = isHttpUrl(raw.sourceUrl) ? raw.sourceUrl : null;
  const reject = (reason: string): { ok: false; value: Rejected } => ({
    ok: false,
    value: { name: name || "(unnamed)", brand: brandName || "(no brand)", reason, origin, sourceUrl },
  });

  if (!name) return reject("missing name");
  if (!brandName) return reject("missing brand");

  const def = CATEGORY_BY_ID.get(categoryId);
  if (!def) return reject(`unknown categoryId "${categoryId}" (not in CATEGORY_DEFS)`);

  const draftReasons: string[] = [];

  /* -- specs -------------------------------------------------------- */
  const fieldByKey = new Map(def.specFields.map((f) => [f.key, f]));
  const rawSpecs = (raw.specs && typeof raw.specs === "object" ? raw.specs : {}) as Raw;
  const specs: SpecValues = {};
  for (const [key, value] of Object.entries(rawSpecs)) {
    if (value === null || value === undefined || value === "") continue;
    const field = fieldByKey.get(key);
    if (!field) {
      console.warn(`  ! ${name}: dropped unknown spec key "${key}" (not on category "${categoryId}")`);
      continue;
    }
    const result = coerceSpec(field, value);
    if (!result.ok) {
      console.warn(`  ! ${name}: dropped spec "${key}" — ${result.why}`);
      if (field.required) {
        draftReasons.push(`required spec "${key}" dropped in validation (${result.why})`);
      }
      continue;
    }
    specs[key] = result.value;
  }

  /* -- platforms ---------------------------------------------------- */
  const rawPlatforms = Array.isArray(raw.platforms) ? raw.platforms : [];
  const platforms = rawPlatforms.filter((p): p is Platform => PLATFORMS.includes(p as Platform));
  const droppedPlatforms = rawPlatforms.filter((p) => !PLATFORMS.includes(p as Platform));
  if (droppedPlatforms.length) {
    console.warn(`  ! ${name}: dropped platform(s) ${JSON.stringify(droppedPlatforms)}`);
  }
  if (!platforms.length) platforms.push("pc");

  /* -- status ------------------------------------------------------- */
  let status: (typeof STATUSES)[number] = "draft";
  if (typeof raw.status === "string" && (STATUSES as readonly string[]).includes(raw.status)) {
    status = raw.status as (typeof STATUSES)[number];
  } else {
    draftReasons.push(`unrecognized status ${JSON.stringify(raw.status)} — defaulted to draft`);
  }
  if (draftReasons.length) status = "draft";
  if (status === "draft" && !draftReasons.length) {
    draftReasons.push("flagged draft by research (see notes)");
  }

  /* -- scalars ------------------------------------------------------ */
  const msrpCents =
    typeof raw.msrpCents === "number" && Number.isFinite(raw.msrpCents) && raw.msrpCents >= 0
      ? Math.round(raw.msrpCents)
      : null;
  const imageUrl = isHttpUrl(raw.imageUrl) ? raw.imageUrl : null;
  const description = typeof raw.description === "string" && raw.description.trim() ? raw.description.trim() : null;
  const notes = typeof raw.notes === "string" && raw.notes.trim() ? raw.notes.trim() : null;

  const alias = BRAND_ALIASES[brandName.toLowerCase()];
  const brandId = alias?.id ?? kebab(brandName);
  if (!brandId) return reject(`brand "${brandName}" produced an empty id`);

  return {
    ok: true,
    value: {
      row: {
        // slug + id are assigned after collision resolution.
        id: "",
        slug: "",
        categoryId,
        brandId,
        name,
        status,
        msrpCents,
        imageUrl,
        description,
        platforms,
        specs,
      },
      brandId,
      brandName: alias?.name ?? brandName,
      sourceUrl,
      notes,
      draftReasons,
      origin,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Review file                                                        */
/* ------------------------------------------------------------------ */

function escapeMd(text: string): string {
  return text.replace(/\r?\n/g, " ").trim();
}

function writeReview(
  drafts: { prepared: Prepared; slug: string; imported: boolean }[],
  rejected: Rejected[],
  skipped: { prepared: Prepared; slug: string }[],
  merged: { kept: Prepared; dropped: Prepared }[],
): void {
  const byReason = new Map<string, typeof drafts>();
  for (const entry of drafts) {
    const reason = entry.prepared.draftReasons[0] ?? "draft (no reason recorded)";
    const bucket = byReason.get(reason) ?? [];
    bucket.push(entry);
    byReason.set(reason, bucket);
  }

  const lines: string[] = [];
  lines.push("# RSS-gap import — founder review list");
  lines.push("");
  lines.push(
    "Generated by `npm run db:import-rss-gap`. Every product below landed in the catalog as **draft** — it is not visible on the public site until someone flips it to `active` in `/admin`.",
  );
  lines.push("");
  lines.push(
    "`sourceUrl` and `notes` have no database columns, so they live here. Verify the note against the source, correct the row in the admin, then set the status.",
  );
  lines.push("");
  lines.push(`- Draft products awaiting review: **${drafts.length}**`);
  lines.push(`- Records skipped (slug already in the catalog): **${skipped.length}**`);
  lines.push(`- Duplicate research records merged: **${merged.length}**`);
  lines.push(`- Records rejected by validation: **${rejected.length}**`);
  lines.push("");

  for (const [reason, entries] of [...byReason.entries()].sort((a, b) => b[1].length - a[1].length)) {
    lines.push(`## ${reason.charAt(0).toUpperCase()}${reason.slice(1)} (${entries.length})`);
    lines.push("");
    for (const { prepared, slug, imported } of entries.sort((a, b) =>
      `${a.prepared.brandName}${a.prepared.row.name}`.localeCompare(`${b.prepared.brandName}${b.prepared.row.name}`),
    )) {
      lines.push(`### ${prepared.brandName} — ${prepared.row.name}`);
      lines.push("");
      lines.push(`- Category: \`${prepared.row.categoryId}\` · Slug: \`${slug}\``);
      lines.push(
        `- MSRP: ${prepared.row.msrpCents == null ? "_not published_" : `$${(prepared.row.msrpCents / 100).toFixed(2)}`}`,
      );
      if (!imported) lines.push("- Status: **not imported this run** (slug already existed)");
      lines.push(`- Source: ${prepared.sourceUrl ? `<${prepared.sourceUrl}>` : "_none_"}`);
      if (prepared.draftReasons.length > 1) {
        lines.push(`- Also: ${prepared.draftReasons.slice(1).map(escapeMd).join("; ")}`);
      }
      lines.push(`- Notes: ${prepared.notes ? escapeMd(prepared.notes) : "_none recorded_"}`);
      lines.push("");
    }
  }

  if (skipped.length) {
    lines.push(`## Appendix — already in the catalog, not re-imported (${skipped.length})`);
    lines.push("");
    lines.push(
      "The importer never overwrites an existing product row, so these were skipped. After a successful import that is every record in the research set — the list stays here because it is the only home for the `notes` and source link of the products that went in as **active**.",
    );
    lines.push("");
    for (const { prepared, slug } of skipped) {
      lines.push(
        `- \`${slug}\` — ${prepared.brandName} ${prepared.row.name}${prepared.notes ? ` — ${escapeMd(prepared.notes)}` : ""}${prepared.sourceUrl ? ` (<${prepared.sourceUrl}>)` : ""}`,
      );
    }
    lines.push("");
  }

  if (merged.length) {
    lines.push(`## Appendix — duplicate records merged (${merged.length})`);
    lines.push("");
    lines.push("Same brand, same name, same source page — imported once. Listed here so the duplication in the research set is visible.");
    lines.push("");
    for (const { kept, dropped } of merged) {
      lines.push(`- ${kept.brandName} — ${kept.row.name} (\`${kept.origin}\` + \`${dropped.origin}\`)`);
    }
    lines.push("");
  }

  if (rejected.length) {
    lines.push(`## Appendix — rejected by validation (${rejected.length})`);
    lines.push("");
    for (const r of rejected) {
      lines.push(`- ${r.brand} — ${r.name} (\`${r.origin}\`): ${r.reason}${r.sourceUrl ? ` (<${r.sourceUrl}>)` : ""}`);
    }
    lines.push("");
  }

  fs.writeFileSync(REVIEW_FILE, lines.join("\n"), "utf8");
}

/* ------------------------------------------------------------------ */
/* Main                                                               */
/* ------------------------------------------------------------------ */

async function main() {
  /* -- read chunks, deterministically ordered ----------------------- */
  const files = fs
    .readdirSync(IMPORT_DIR)
    .filter((f) => /^chunk-.*\.json$/i.test(f))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] ?? 0);
      const nb = Number(b.match(/\d+/)?.[0] ?? 0);
      return na - nb || a.localeCompare(b);
    });

  if (!files.length) {
    console.error(`No chunk-*.json found in ${IMPORT_DIR}`);
    process.exit(1);
  }

  const prepared: Prepared[] = [];
  const rejected: Rejected[] = [];

  for (const file of files) {
    const parsed = JSON.parse(fs.readFileSync(path.join(IMPORT_DIR, file), "utf8")) as unknown;
    const list = (parsed as { products?: unknown })?.products;
    if (!Array.isArray(list)) {
      console.warn(`  ! ${file}: no "products" array — skipped`);
      continue;
    }
    for (const raw of list) {
      const result = prepare((raw ?? {}) as Raw, file);
      if (result.ok) prepared.push(result.value);
      else {
        rejected.push(result.value);
        console.warn(`  ! ${file}: rejected "${result.value.name}" — ${result.value.reason}`);
      }
    }
  }

  console.log(`Read ${files.length} chunk file(s) → ${prepared.length} valid record(s), ${rejected.length} rejected.`);

  /* -- merge duplicate research records ----------------------------- */
  // The same product was researched twice in a few chunks. Same brand + same
  // name + same source page = one product, not two catalog rows. (Variants
  // that merely share a product page keep distinct names, so they survive.)
  const seen = new Map<string, Prepared>();
  const merged: { kept: Prepared; dropped: Prepared }[] = [];
  for (const p of prepared) {
    const key = `${p.brandId}|${kebab(p.row.name)}|${normalizeUrl(p.sourceUrl)}`;
    const first = seen.get(key);
    if (!first) {
      seen.set(key, p);
      continue;
    }
    merged.push({ kept: first, dropped: p });
    // Disagreement between the two records is resolved conservatively:
    // a human looks at it before it goes live.
    if (p.row.status === "draft" && first.row.status === "active") {
      first.row.status = "draft";
      first.draftReasons.unshift(`duplicate research record (${p.origin}) flagged this draft`);
    }
    if (p.notes && p.notes !== first.notes) {
      first.notes = first.notes ? `${first.notes} — (duplicate record, ${p.origin}) ${p.notes}` : p.notes;
    }
    console.warn(`  ~ merged duplicate: ${p.brandName} ${p.row.name} (${first.origin} + ${p.origin})`);
  }
  const records = [...seen.values()];
  if (merged.length) console.log(`Merged ${merged.length} duplicate record(s) → ${records.length} unique product(s).`);

  /* -- existing catalog --------------------------------------------- */
  const existingBrands = new Set((await db.select({ id: brands.id }).from(brands)).map((b) => b.id));
  const existingSlugs = new Set((await db.select({ slug: products.slug }).from(products)).map((p) => p.slug));

  /* -- brands to add ------------------------------------------------ */
  const newBrands = new Map<string, { id: string; name: string; hosts: Map<string, number> }>();
  for (const p of records) {
    if (existingBrands.has(p.brandId)) continue;
    const entry = newBrands.get(p.brandId) ?? { id: p.brandId, name: p.brandName, hosts: new Map() };
    const host = p.sourceUrl ? hostOf(p.sourceUrl) : null;
    if (host && !NON_BRAND_HOSTS.has(host)) entry.hosts.set(host, (entry.hosts.get(host) ?? 0) + 1);
    newBrands.set(p.brandId, entry);
  }

  const brandRows = [...newBrands.values()].map((b) => {
    const topHost = [...b.hosts.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    return { id: b.id, name: b.name, websiteUrl: topHost ? `https://${topHost}` : null };
  });

  /* -- slug assignment ---------------------------------------------- */
  const usedInRun = new Set<string>();
  const toInsert: { prepared: Prepared; slug: string }[] = [];
  const skipped: { prepared: Prepared; slug: string }[] = [];

  for (const p of records) {
    const base = baseSlug(p.brandId, p.row.name);
    if (existingSlugs.has(base)) {
      skipped.push({ prepared: p, slug: base });
      continue;
    }
    let slug = base;
    let n = 2;
    while (usedInRun.has(slug) || existingSlugs.has(slug)) slug = `${base}-${n++}`;
    usedInRun.add(slug);
    toInsert.push({ prepared: p, slug });
  }

  const rows: ProductRow[] = toInsert.map(({ prepared: p, slug }) => ({
    ...p.row,
    id: `prod_${slug}`,
    slug,
  }));

  const activeCount = rows.filter((r) => r.status === "active").length;
  const draftCount = rows.filter((r) => r.status === "draft").length;

  console.log(`Brands to add: ${brandRows.length}`);
  console.log(`Products to insert: ${rows.length} (${activeCount} active / ${draftCount} draft)`);
  console.log(`Products skipped (slug already in catalog): ${skipped.length}`);

  /* -- write ---------------------------------------------------------- */
  let brandsAdded = 0;
  let inserted = 0;

  if (DRY_RUN) {
    console.log("--dry-run: no writes performed.");
  } else {
    if (brandRows.length) {
      const added = await db.insert(brands).values(brandRows).onConflictDoNothing().returning({ id: brands.id });
      brandsAdded = added.length;
    }

    // Batched, INSERT-only. onConflictDoNothing is the belt-and-braces guard
    // that an existing product row is never rewritten.
    const BATCH = 100;
    for (let i = 0; i < rows.length; i += BATCH) {
      const batch = rows.slice(i, i + BATCH);
      const done = await db.insert(products).values(batch).onConflictDoNothing().returning({ id: products.id });
      inserted += done.length;
    }
  }

  /* -- review file ---------------------------------------------------- */
  const insertedIds = new Set(rows.map((r) => r.slug));
  const drafts = [
    ...toInsert
      .filter(({ prepared: p }) => p.row.status === "draft")
      .map(({ prepared: p, slug }) => ({ prepared: p, slug, imported: insertedIds.has(slug) })),
    ...skipped
      .filter(({ prepared: p }) => p.row.status === "draft")
      .map(({ prepared: p, slug }) => ({ prepared: p, slug, imported: false })),
  ];
  writeReview(drafts, rejected, skipped, merged);

  console.log("");
  console.log("Import complete.");
  console.log(`  brands added:   ${brandsAdded}`);
  console.log(`  products added: ${inserted} (${activeCount} active / ${draftCount} draft)`);
  console.log(`  skipped:        ${skipped.length}`);
  console.log(`  merged dupes:   ${merged.length}`);
  console.log(`  rejected:       ${rejected.length}`);
  console.log(`  review file:    ${REVIEW_FILE}`);

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
