/**
 * Regenerate the per-route OG cards.
 *
 * 1. node scripts/og/generate-cards.mjs      → writes card-*.html here
 * 2. serve the repo root (e.g. python3 -m http.server 8899) — file:// is
 *    blocked by the Chrome extension.
 * 3. In a ~1920-wide window, override the zoom so the card renders WIDER
 *    than 1200 device px, then screenshot and downscale (lanczos3, q84):
 *
 *      document.documentElement.style.zoom = (window.innerWidth * 0.88) / 1200
 *
 *    Downscale, never upscale — the first attempt captured ~1145px and
 *    scaled up, which is what made it look soft. The 0.88 leaves room to
 *    park the pointer clear of the card; a hovering cursor bakes into the
 *    capture otherwise.
 *
 * Copy is lifted from each page's own metadata so a card can't drift from
 * what the page actually says. The parts count must match the `numberOfItems`
 * that /parts emits in its own JSON-LD (ACTIVE products only — an earlier
 * draft said 555, which counted unpublished drafts and contradicted our
 * structured data on the most-shared image we have).
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** Cards are served from the repo root, so assets resolve two levels up. */
const ASSETS = "../../public";

export const ROUTES = [
  { slug: "root", out: "app/opengraph-image.jpg",
    head: ["Turnkey racing simulators,", "delivered"],
    tag: "Specced, built, wired, and calibrated on-site — so it drives right the day it arrives.",
    stats: [["429","Parts catalogued"],["17","Categories"],["3","Build tiers"]] },
  { slug: "services", out: "app/services/opengraph-image.jpg",
    head: ["Specced, sourced,", "installed"],
    tag: "Consultation, sourcing, delivery, installation, calibration, and post-install support.",
    stats: [["3","Build tiers"],["6","Steps, spec to support"],["429","Parts to choose from"]] },
  { slug: "about", out: "app/about/opengraph-image.jpg",
    head: ["Built by engineers", "who race"],
    tag: "Founded to bring real motorsport rigor to sim racing installation.",
    stats: [["3","Co-founders"],["UT","Longhorn Racing bench"],["ATX","Where we build"]] },
  { slug: "contact", out: "app/contact/opengraph-image.jpg",
    head: ["Tell us about", "the build"],
    tag: "We'll come back with a clear recommendation within 24 hours.",
    stats: [["24h","Typical reply"],["3","Build tiers"],["ATX","On-site install"]] },
];

const card = (r) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="_base.css">
<style>
html { zoom: 1.48; }
body { position:relative; color:#faf7ef; }
.photo { position:absolute; inset:0; background:url('${ASSETS}/gal_05.JPG') center/cover no-repeat; }
.scrim { position:absolute; inset:0; background:linear-gradient(100deg,#111111 0%,rgba(17,17,17,0.95) 34%,rgba(17,17,17,0.68) 55%,rgba(17,17,17,0.22) 82%,rgba(17,17,17,0.10) 100%); }
.floor { position:absolute; inset:0; background:linear-gradient(0deg,rgba(17,17,17,0.80) 0%,rgba(17,17,17,0.25) 26%,rgba(17,17,17,0) 46%); }
.inner { position:relative; height:100%; padding:56px 64px; display:flex; flex-direction:column; justify-content:space-between; }
h1 { font-size:84px; font-weight:600; line-height:0.93; max-width:760px; }
.gold { color:#ba7517; position:relative; display:inline-block; }
.gold svg { position:absolute; left:0; right:0; bottom:-0.17em; width:100%; height:0.17em; overflow:visible; }
.rule { width:64px; height:3px; background:#ba7517; margin:20px 0 16px; }
.tag { font-size:19px; color:#cfcbc2; max-width:520px; line-height:1.45; }
.stats { display:flex; gap:0; border-top:1px solid rgba(250,247,239,0.20); padding-top:18px; }
.stat { padding-right:38px; }
.stat + .stat { padding-left:38px; border-left:1px solid rgba(250,247,239,0.20); }
.stat .n { font-family:'Barlow Condensed',sans-serif; font-size:40px; font-weight:600; line-height:1; }
.stat .l { font-size:11px; letter-spacing:0.18em; text-transform:uppercase; color:#a5a199; margin-top:5px; }
</style></head><body>
<div class="photo"></div><div class="scrim"></div><div class="floor"></div>
<div class="inner">
  <div class="mark"><img src="${ASSETS}/logo_ch.png"><span class="wordmark">Trophy<span style="color:#ba7517">Sim</span></span></div>
  <div>
    <h1 class="display">${r.head[0]}
      <span class="gold">${r.head[1]}
        <svg viewBox="0 0 300 14" preserveAspectRatio="none"><path d="M 4 11 Q 150 1 296 11" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>
      </span>.
    </h1>
    <div class="rule"></div>
    <p class="tag">${r.tag}</p>
  </div>
  <div class="stats">
    ${r.stats.map(([n,l])=>`<div class="stat"><div class="n">${n}</div><div class="l">${l}</div></div>`).join("\n    ")}
  </div>
</div>
</body></html>`;

for (const r of ROUTES) {
  writeFileSync(path.join(HERE, `card-${r.slug}.html`), card(r));
  console.log(`card-${r.slug}.html → ${r.out}`);
}
