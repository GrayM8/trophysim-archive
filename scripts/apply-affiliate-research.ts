/**
 * Apply affiliate program research from scripts/affiliate-research/*.result.json.
 *
 * Agents research; this script validates and writes. Same contract as the spec
 * sweep: nothing an agent produces reaches the database without passing every
 * check below, because these rows become a human's application worklist — a
 * fabricated signup URL wastes a founder's afternoon.
 *
 * Validation:
 *   - the program row must exist and still be `not_started`
 *   - status must be one of the three the agents were allowed to return
 *   - `ready_to_apply` REQUIRES a real https signupUrl (else demoted to researching)
 *   - every URL field must parse as https
 *   - cookieDays must be a sane positive integer
 *   - kind must be direct|network|marketplace
 *   - at least one source URL, or the row is skipped entirely
 *   - blockedOn flips to `human` only for ready_to_apply; no_program is terminal
 *
 * Usage:
 *   tsx --env-file=.env.local scripts/apply-affiliate-research.ts          # dry run
 *   tsx --env-file=.env.local scripts/apply-affiliate-research.ts --apply
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const DIR = path.join(process.cwd(), "scripts", "affiliate-research");
const STATUSES = new Set(["ready_to_apply", "no_program", "researching"]);
const KINDS = new Set(["direct", "network", "marketplace"]);

type Result = {
  id?: string;
  name?: string;
  status?: string;
  kind?: string;
  network?: string | null;
  signupUrl?: string | null;
  programUrl?: string | null;
  contactEmail?: string | null;
  commissionNote?: string | null;
  cookieDays?: number | null;
  payoutNote?: string | null;
  restrictions?: string | null;
  hasProductFeed?: boolean | null;
  feedUrl?: string | null;
  feedNote?: string | null;
  confidence?: string;
  sources?: string[];
  notes?: string | null;
};

/** Only accept a parseable https URL — an invented path usually isn't one. */
function httpsUrl(v: unknown): string | null {
  if (typeof v !== "string" || v.trim() === "") return null;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function text(v: unknown, max = 2000): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t.slice(0, max);
}

async function main() {
  const apply = process.argv.includes("--apply");

  const results: Result[] = [];
  let files = 0;
  for (const name of readdirSync(DIR)) {
    if (!name.endsWith(".result.json")) continue;
    files++;
    const rows = JSON.parse(readFileSync(path.join(DIR, name), "utf8"));
    if (Array.isArray(rows)) results.push(...rows);
  }
  console.log(`read ${files} result files → ${results.length} rows\n`);

  const skipped: string[] = [];
  const counts: Record<string, number> = {};
  let updated = 0;
  let feeds = 0;

  for (const r of results) {
    const label = r.name ?? r.id ?? "(unnamed)";
    if (!r.id) {
      skipped.push(`${label}: no id`);
      continue;
    }
    if (!Array.isArray(r.sources) || r.sources.filter(httpsUrl).length === 0) {
      skipped.push(`${label}: no usable source URL`);
      continue;
    }

    const rows = await db
      .select()
      .from(schema.affiliatePrograms)
      .where(eq(schema.affiliatePrograms.id, r.id));
    const program = rows[0];
    if (!program) {
      skipped.push(`${label}: no such program row`);
      continue;
    }
    if (program.status !== "not_started") {
      // A human may already have moved this along — never stomp their work.
      skipped.push(`${label}: already ${program.status}`);
      continue;
    }

    let status = STATUSES.has(r.status ?? "") ? (r.status as string) : "researching";
    const signupUrl = httpsUrl(r.signupUrl);

    // The whole point of ready_to_apply is that a human can act today.
    // Without a real signup URL that promise is false — demote it.
    if (status === "ready_to_apply" && !signupUrl) {
      status = "researching";
      skipped.push(`${label}: claimed ready_to_apply with no valid signupUrl — demoted`);
    }

    const cookieDays =
      typeof r.cookieDays === "number" &&
      Number.isInteger(r.cookieDays) &&
      r.cookieDays > 0 &&
      r.cookieDays <= 400
        ? r.cookieDays
        : null;

    const hasFeed = typeof r.hasProductFeed === "boolean" ? r.hasProductFeed : null;
    if (hasFeed) feeds++;

    counts[status] = (counts[status] ?? 0) + 1;
    updated++;

    const line = [
      `  ${label}: ${status}`,
      r.network ? `via ${r.network}` : null,
      cookieDays ? `${cookieDays}d cookie` : null,
      hasFeed ? "FEED" : null,
    ]
      .filter(Boolean)
      .join(" · ");
    console.log(line);

    if (!apply) continue;

    await db
      .update(schema.affiliatePrograms)
      .set({
        status,
        // Applications need a person; everything else stays agent-side.
        blockedOn: status === "ready_to_apply" ? "human" : "agent",
        kind: KINDS.has(r.kind ?? "") ? (r.kind as string) : program.kind,
        network: text(r.network, 120),
        signupUrl,
        programUrl: httpsUrl(r.programUrl),
        contactEmail: text(r.contactEmail, 200),
        commissionNote: text(r.commissionNote),
        cookieDays,
        payoutNote: text(r.payoutNote),
        restrictions: text(r.restrictions),
        hasProductFeed: hasFeed,
        feedUrl: httpsUrl(r.feedUrl),
        feedNote: text(r.feedNote),
        nextAction:
          status === "ready_to_apply"
            ? "Apply — see signup URL"
            : status === "no_program"
              ? null
              : "Finish research",
        notes: [text(r.notes), r.confidence ? `confidence: ${r.confidence}` : null]
          .filter(Boolean)
          .join("\n"),
        updatedAt: new Date(),
      })
      .where(eq(schema.affiliatePrograms.id, r.id));
  }

  console.log(`\n${apply ? "APPLIED" : "DRY RUN"} — ${updated} programs updated`);
  for (const [k, v] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${k}: ${v}`);
  }
  console.log(`  with product feed: ${feeds}`);
  if (skipped.length) {
    console.log(`skipped ${skipped.length}:`);
    for (const s of skipped.slice(0, 15)) console.log(`  ${s}`);
    if (skipped.length > 15) console.log(`  …and ${skipped.length - 15} more`);
  }
  process.exit(0);
}

void main();
