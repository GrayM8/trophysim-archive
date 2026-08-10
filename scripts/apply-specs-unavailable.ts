/**
 * Backfill `products.specs_unavailable` from the agents' `unresolved` entries.
 *
 * These are spec keys that were researched and confirmed NOT published by the
 * manufacturer. Recording them is deliberately NOT the same as writing a
 * placeholder into `specs`: the rules engine treats an absent spec as
 * meaningful (a cockpit with no `torqueRatingNm` still warns from
 * `construction`), so a sentinel would silence a real customer-facing
 * warning. This only tells the coverage panel to stop nagging.
 *
 * Validation — nothing lands without passing all of it:
 *   - product exists and is active
 *   - the key is actually DEFINED on that product's category
 *   - the key is genuinely still missing from `specs` (a later fill wins)
 *   - the entry carries a reason (an agent that just shrugged is ignored)
 *
 * Usage:
 *   tsx --env-file=.env.local scripts/apply-specs-unavailable.ts          # dry run
 *   tsx --env-file=.env.local scripts/apply-specs-unavailable.ts --apply
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { SpecField, SpecValues } from "@/lib/configurator/types";

const DIR = path.join(process.cwd(), "scripts", "spec-research");

type Unresolved = { key?: string; reason?: string };
type ResultRow = { id?: string; slug?: string; unresolved?: Unresolved[] };

function isEmpty(specs: SpecValues, key: string): boolean {
  const v = (specs as Record<string, unknown>)[key];
  return v === undefined || v === null || v === "";
}

async function main() {
  const apply = process.argv.includes("--apply");

  // Collect (productId -> keys) from every result file.
  const wanted = new Map<string, Set<string>>();
  let files = 0;
  for (const name of readdirSync(DIR)) {
    if (!name.endsWith(".result.json")) continue;
    if (name.includes("superseded")) continue; // stale pre-fix output
    files++;
    const rows: ResultRow[] = JSON.parse(
      readFileSync(path.join(DIR, name), "utf8"),
    );
    for (const row of rows) {
      if (!row.id) continue;
      for (const u of row.unresolved ?? []) {
        // An entry with no reason is a shrug, not a finding.
        if (!u.key || !u.reason || u.reason.trim().length < 10) continue;
        const set = wanted.get(row.id) ?? new Set<string>();
        set.add(u.key);
        wanted.set(row.id, set);
      }
    }
  }
  console.log(`read ${files} result files → ${wanted.size} products referenced`);

  const categories = await db.select().from(schema.categories);
  const definedKeys = new Map<string, Set<string>>(
    categories.map((c) => [
      c.id,
      new Set((c.specFields as SpecField[]).map((f) => f.key)),
    ]),
  );

  let updated = 0;
  let keysWritten = 0;
  const skipped: string[] = [];

  for (const [productId, keys] of wanted) {
    const rows = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, productId));
    const product = rows[0];
    if (!product) {
      skipped.push(`${productId}: no such product`);
      continue;
    }
    if (product.status !== "active") {
      skipped.push(`${product.slug}: not active`);
      continue;
    }

    const allowed = definedKeys.get(product.categoryId) ?? new Set<string>();
    const existing = new Set(product.specsUnavailable ?? []);
    const additions: string[] = [];

    for (const key of keys) {
      if (!allowed.has(key)) {
        skipped.push(`${product.slug}/${key}: not defined on ${product.categoryId}`);
        continue;
      }
      if (!isEmpty(product.specs, key)) {
        // Someone (or a later pass) filled it — a real value always wins.
        skipped.push(`${product.slug}/${key}: already has a value`);
        continue;
      }
      if (existing.has(key)) continue;
      additions.push(key);
    }

    if (additions.length === 0) continue;
    const next = [...existing, ...additions].sort();
    console.log(`  ${product.slug}: +${additions.join(", ")}`);
    keysWritten += additions.length;
    updated++;

    if (apply) {
      await db
        .update(schema.products)
        .set({ specsUnavailable: next, updatedAt: new Date() })
        .where(eq(schema.products.id, product.id));
    }
  }

  console.log(
    `\n${apply ? "APPLIED" : "DRY RUN"} — ${updated} products, ${keysWritten} keys marked unavailable`,
  );
  if (skipped.length) {
    console.log(`skipped ${skipped.length}:`);
    for (const s of skipped.slice(0, 12)) console.log(`  ${s}`);
    if (skipped.length > 12) console.log(`  …and ${skipped.length - 12} more`);
  }
  process.exit(0);
}

void main();
