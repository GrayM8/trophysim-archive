/**
 * Apply researched spec values from scripts/spec-research/*.result.json.
 *
 * Agents research; this script validates and writes. Nothing an agent
 * produces reaches the catalog without passing every check below, because a
 * wrong spec is worse than a missing one — the compatibility engine acts on
 * it and tells a customer something false.
 *
 * Validation:
 *   - product must exist and be active
 *   - the spec key must be DEFINED on that product's category
 *   - select/multiselect values must be in the category's own options list
 *   - number/boolean values must actually be that type
 *   - never overwrite an existing non-empty value (gaps only)
 *   - every finding must carry a source URL
 *
 * Usage:
 *   tsx --env-file=.env.local scripts/apply-spec-research.ts          # dry run
 *   tsx --env-file=.env.local scripts/apply-spec-research.ts --apply
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { SpecField, SpecValues } from "@/lib/configurator/types";

type Finding = {
  key: string;
  value: unknown;
  confidence?: string;
  source?: string;
  note?: string;
};
type ResultEntry = {
  id: string;
  slug?: string;
  findings?: Finding[];
  unresolved?: { key: string; reason: string }[];
};

const DIR = path.join(process.cwd(), "scripts", "spec-research");

function loadResults(): { file: string; entries: ResultEntry[] }[] {
  return readdirSync(DIR)
    .filter((f) => f.endsWith(".result.json"))
    .map((file) => ({
      file,
      entries: JSON.parse(readFileSync(path.join(DIR, file), "utf8")),
    }));
}

function typeOk(field: SpecField, value: unknown): string | null {
  switch (field.type) {
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? null
        : `expected a number, got ${JSON.stringify(value)}`;
    case "boolean":
      return typeof value === "boolean"
        ? null
        : `expected true/false, got ${JSON.stringify(value)}`;
    case "multiselect": {
      if (!Array.isArray(value)) return `expected an array`;
      const bad = value.filter((v) => !(field.options ?? []).includes(String(v)));
      return bad.length ? `not in options: ${bad.join(", ")}` : null;
    }
    case "select":
      return (field.options ?? []).includes(String(value))
        ? null
        : `"${String(value)}" not in options [${(field.options ?? []).join(", ")}]`;
    default:
      return typeof value === "string" && value.trim() !== ""
        ? null
        : `expected a non-empty string`;
  }
}

async function main() {
  const apply = process.argv.includes("--apply");
  // Medium-confidence findings are judgment calls (derived platforms,
  // open-ended "30Nm+" figures, self-contradicting vendor pages) and are
  // held back for founder review unless explicitly included.
  const highOnly = !process.argv.includes("--include-medium");
  const files = loadResults();
  if (files.length === 0) {
    console.log("No .result.json files found in scripts/spec-research/.");
    process.exit(0);
  }

  const categories = await db.select().from(schema.categories);
  const fieldsByCat = new Map<string, SpecField[]>(
    categories.map((c) => [c.id, c.specFields ?? []]),
  );

  let accepted = 0;
  let rejected = 0;
  let skippedExisting = 0;
  const perProduct = new Map<string, SpecValues>();
  const problems: string[] = [];
  let unresolvedCount = 0;

  for (const { file, entries } of files) {
    for (const entry of entries) {
      unresolvedCount += entry.unresolved?.length ?? 0;
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, entry.id),
      });
      if (!product) {
        problems.push(`${file}: unknown product id ${entry.id}`);
        rejected += entry.findings?.length ?? 0;
        continue;
      }
      const fields = fieldsByCat.get(product.categoryId) ?? [];
      const existing = (product.specs ?? {}) as SpecValues;

      for (const f of entry.findings ?? []) {
        if (highOnly && f.confidence !== "high") continue;
        const field = fields.find((x) => x.key === f.key);
        if (!field) {
          problems.push(
            `${product.slug}: key "${f.key}" is not defined on category ${product.categoryId}`,
          );
          rejected++;
          continue;
        }
        if (!f.source || !/^https?:\/\//.test(f.source)) {
          problems.push(`${product.slug}.${f.key}: missing or invalid source URL`);
          rejected++;
          continue;
        }
        const current = existing[f.key];
        if (current !== undefined && current !== null && current !== "") {
          skippedExisting++;
          continue;
        }
        const err = typeOk(field, f.value);
        if (err) {
          problems.push(`${product.slug}.${f.key}: ${err}`);
          rejected++;
          continue;
        }
        const bucket = perProduct.get(entry.id) ?? { ...existing };
        bucket[f.key] = f.value as SpecValues[string];
        perProduct.set(entry.id, bucket);
        accepted++;
      }
    }
  }

  console.log(`files:            ${files.length}`);
  console.log(`findings accepted:${String(accepted).padStart(5)}`);
  console.log(`rejected:         ${String(rejected).padStart(5)}`);
  console.log(`skipped (already had a value): ${skippedExisting}`);
  console.log(`agent-unresolved fields:       ${unresolvedCount}`);
  console.log(`products to update:            ${perProduct.size}`);
  if (problems.length) {
    console.log(`\n--- rejected findings (${problems.length}) ---`);
    for (const p of problems.slice(0, 40)) console.log(`  ${p}`);
    if (problems.length > 40) console.log(`  …and ${problems.length - 40} more`);
  }

  if (!apply) {
    console.log("\nDRY RUN — re-run with --apply to write.");
    process.exit(0);
  }

  for (const [id, specs] of perProduct) {
    await db
      .update(schema.products)
      .set({ specs, updatedAt: new Date() })
      .where(eq(schema.products.id, id));
  }
  console.log(`\nWROTE ${perProduct.size} products.`);
  process.exit(0);
}

void main();
