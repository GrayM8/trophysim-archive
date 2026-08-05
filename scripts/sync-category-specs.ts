/**
 * Push CATEGORY_DEFS' specFields to the categories table WITHOUT re-running
 * the full seed (which would overwrite admin edits to seeded products).
 * Updates only the spec_fields jsonb — names, sort order, and category
 * images are left alone. Safe to re-run any time a spec key is added.
 *
 * Usage: tsx --env-file=.env.local scripts/sync-category-specs.ts
 */
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { CATEGORY_DEFS } from "@/lib/configurator/specs";

async function main() {
  for (const def of CATEGORY_DEFS) {
    const res = await db
      .update(categories)
      .set({ specFields: def.specFields })
      .where(eq(categories.id, def.id));
    console.log(`${def.id}: ${res.rowCount} row updated`);
  }
  process.exit(0);
}

void main();
