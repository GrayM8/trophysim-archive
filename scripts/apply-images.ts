/**
 * One-off: apply agent-sourced product images + verified MSRPs.
 * - imageUrl: applied only where the DB value is currently null.
 * - msrpCents: applied only for clean confirmations (no notes on the entry);
 *   entries with notes (revisions, discontinuations, unverified) are
 *   reported for founder review instead.
 * Usage: tsx --env-file=.env.local scripts/apply-images.ts <dir-with-images-*.json>
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

type Entry = {
  slug: string;
  imageUrl: string | null;
  msrpCents: number | null;
  sourceUrl: string | null;
  notes?: string;
};

function isSafeImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function main() {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: tsx scripts/apply-images.ts <dir>");
    process.exit(1);
  }
  const files = readdirSync(dir).filter(
    (f) => f.startsWith("images-") && f.endsWith(".json"),
  );
  console.log(`Reading ${files.length} result files: ${files.join(", ")}`);

  let imagesApplied = 0;
  let imagesSkippedExisting = 0;
  let pricesApplied = 0;
  const review: string[] = [];
  const missing: string[] = [];

  for (const file of files) {
    const entries = JSON.parse(
      // Tolerate a UTF-8 BOM (PowerShell-written files).
      readFileSync(join(dir, file), "utf8").replace(/^﻿/, ""),
    ) as Entry[];
    for (const entry of entries) {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.slug, entry.slug),
      });
      if (!product) {
        missing.push(entry.slug);
        continue;
      }

      const updates: Partial<typeof schema.products.$inferInsert> = {};

      if (entry.imageUrl && isSafeImageUrl(entry.imageUrl)) {
        if (product.imageUrl === null) {
          updates.imageUrl = entry.imageUrl;
          imagesApplied++;
        } else {
          imagesSkippedExisting++;
        }
      }

      const hasNotes = Boolean(entry.notes && entry.notes.trim().length > 0);
      if (entry.msrpCents !== null && !hasNotes) {
        if (product.msrpCents !== entry.msrpCents) {
          updates.msrpCents = entry.msrpCents;
          pricesApplied++;
        }
      } else if (hasNotes) {
        review.push(`${entry.slug}: ${entry.notes}`);
      }

      if (Object.keys(updates).length > 0) {
        await db
          .update(schema.products)
          .set({ ...updates, updatedAt: new Date() })
          .where(eq(schema.products.id, product.id));
      }
    }
  }

  console.log(`\nImages applied:            ${imagesApplied}`);
  console.log(`Images skipped (existing): ${imagesSkippedExisting}`);
  console.log(`Prices updated (clean):    ${pricesApplied}`);
  console.log(`Unknown slugs:             ${missing.length}${missing.length ? " — " + missing.join(", ") : ""}`);
  console.log(`\nFOUNDER REVIEW (${review.length} flagged entries):`);
  for (const line of review) console.log(`  - ${line}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
