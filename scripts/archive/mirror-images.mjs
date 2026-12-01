/**
 * Mirror product + category images into public/archive/ as resized WebP and
 * point data/archive/catalog.json at the local copies.
 *
 *   node scripts/archive/mirror-images.mjs
 *
 * Run after export-snapshot.mjs. No database or env needed.
 *
 * - Vercel Blob images go first and are mandatory (the archive must not
 *   depend on the Blob store); vendor-hosted images follow.
 * - Max edge 800 px, WebP q80. A failed or blocked download keeps the
 *   original URL (the next.config.ts imageHosts allowlist still covers it).
 * - Budget: once the mirrored total passes BUDGET_BYTES, vendor images stop
 *   being mirrored (Blob ones always are).
 * - Idempotent: an existing output file is reused, not re-downloaded.
 * - Writes data/archive/image-mirror.json (url -> local path / failure).
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const CATALOG = join(ROOT, "data", "archive", "catalog.json");
const MANIFEST = join(ROOT, "data", "archive", "image-mirror.json");
const PUBLIC_DIR = join(ROOT, "public");
const BUDGET_BYTES = 60 * 1024 * 1024;
const MAX_EDGE = 800;
const CONCURRENCY = 6;
const TIMEOUT_MS = 25_000;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

const catalog = JSON.parse(readFileSync(CATALOG, "utf8"));

const isBlob = (u) => /\.public\.blob\.vercel-storage\.com\//.test(u);
const isRemote = (u) => typeof u === "string" && /^https?:\/\//.test(u);

/** Every remote image, as { url, local (public path), assign(localPath) }. */
const jobs = [];
for (const p of catalog.products) {
  // Re-runs: a product already pointing at /archive/ keeps its file.
  if (!isRemote(p.imageUrl)) continue;
  jobs.push({
    kind: "product",
    key: p.slug,
    url: p.imageUrl,
    local: `/archive/products/${p.slug}.webp`,
    assign: (v) => (p.imageUrl = v),
  });
}
for (const c of catalog.categories) {
  if (!isRemote(c.imageUrl)) continue;
  jobs.push({
    kind: "category",
    key: c.id,
    url: c.imageUrl,
    local: `/archive/categories/${c.id}.webp`,
    assign: (v) => (c.imageUrl = v),
  });
}
// Blob first: those are the ones that must not be lost.
jobs.sort((a, b) => Number(isBlob(b.url)) - Number(isBlob(a.url)));

mkdirSync(join(PUBLIC_DIR, "archive", "products"), { recursive: true });
mkdirSync(join(PUBLIC_DIR, "archive", "categories"), { recursive: true });

let totalBytes = 0;
let budgetHit = false;
const entries = [];

async function fetchImage(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "user-agent": UA, accept: "image/avif,image/webp,image/*,*/*;q=0.8" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0) throw new Error("empty body");
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

async function run(job) {
  const file = join(PUBLIC_DIR, job.local);
  const blob = isBlob(job.url);
  if (existsSync(file)) {
    const bytes = statSync(file).size;
    totalBytes += bytes;
    job.assign(job.local);
    entries.push({ ...pick(job), status: "mirrored", bytes, blob });
    return;
  }
  if (!blob && (budgetHit || totalBytes > BUDGET_BYTES)) {
    budgetHit = true;
    entries.push({ ...pick(job), status: "skipped-budget", blob });
    return;
  }
  try {
    const input = await fetchImage(job.url);
    const out = await sharp(input, { animated: false, failOn: "none" })
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, alphaQuality: 90, effort: 5 })
      .toBuffer();
    writeFileSync(file, out);
    totalBytes += out.length;
    job.assign(job.local);
    entries.push({ ...pick(job), status: "mirrored", bytes: out.length, blob });
  } catch (err) {
    entries.push({ ...pick(job), status: "failed", error: String(err?.message ?? err), blob });
    if (blob) console.error(`!! BLOB image failed: ${job.url} — ${err}`);
  }
}

function pick(job) {
  return { kind: job.kind, key: job.key, url: job.url, local: job.local };
}

// Simple worker pool; Blob jobs are at the front of the queue.
const queue = [...jobs];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length > 0) {
      const job = queue.shift();
      await run(job);
      if (entries.length % 25 === 0) {
        console.log(`${entries.length}/${jobs.length} … ${(totalBytes / 1048576).toFixed(1)} MB`);
      }
    }
  }),
);

writeFileSync(CATALOG, `${JSON.stringify(catalog, null, 1)}\n`);
entries.sort((a, b) => a.kind.localeCompare(b.kind) || a.key.localeCompare(b.key));
const summary = {
  mirrored: entries.filter((e) => e.status === "mirrored").length,
  mirroredBlob: entries.filter((e) => e.status === "mirrored" && e.blob).length,
  failed: entries.filter((e) => e.status === "failed").length,
  failedBlob: entries.filter((e) => e.status === "failed" && e.blob).length,
  skippedBudget: entries.filter((e) => e.status === "skipped-budget").length,
  totalMB: Number((totalBytes / 1048576).toFixed(2)),
};
writeFileSync(MANIFEST, `${JSON.stringify({ summary, entries }, null, 1)}\n`);
console.log(summary);
for (const e of entries.filter((x) => x.status === "failed")) {
  console.log(`failed: ${e.kind} ${e.key} ${e.url} — ${e.error}`);
}
