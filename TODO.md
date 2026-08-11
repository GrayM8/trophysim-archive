# TODO — task board

Replaces the Notion Website Task Board (Notion retired, August 2026). Source of
truth for what's done and what's pending. Check items off as they land.

## Open

- [ ] **Google Business Profile — decided, waiting on the move** (Aug 2026,
      all three founders): set up as a Service-Area Business using the
      north-campus house as the hidden verification address once Gray +
      Dylan have moved in. Expect video verification — film rig hardware,
      tools, and LLC paperwork at the address in one continuous take. The
      LLC already has a registered agent, so no SOS-filing privacy concern.
      Keep `lib/seo.ts` city-only regardless (SAB addresses stay hidden).
      Service areas to list: Austin, Round Rock, San Antonio, Houston,
      Dallas–Fort Worth (matches the schema's areaServed).
- [x] **Regenerate OG images** — done Aug 11 2026. No longer hero screenshots:
      `scripts/og/generate-cards.mjs` renders a purpose-built card per route
      (root / services / about / contact), so the images stop drifting every
      time the hero changes. 60–67 KB each, well under the ~100 KB unfurl
      budget. Re-run the recipe in that file's header comment to refresh.
- [ ] **Reshoot the OG backdrop against one of our own builds.** `gal_05.JPG`
      is a real GT3 car carrying legible third-party marks (Coca-Cola,
      Michelin, Microsoft, Exxon, Bud Light, Nissan, Le Mans) — it implies a
      motorsport affiliation we don't have. Same layout, our rig, swap the
      one `url()` in the generator.

- [ ] **Catalog freshness pass** (founders, in /admin — from the Aug 2026
      manufacturer sweep; images + unambiguous prices already applied):
      **Revision decisions** — keep old or swap to current: Fanatec CSL DD→
      QR2 $399.99, CSL Pedals→steel $139.99, Podium Hub→QR2 bundle $289.98;
      MOZA R9→V3 $349, R12→V2 $469, R16→Ultra $529, R21→Ultra $699;
      Trak Racer TR8 Pro→V2 $699, TR160→V5 $730; Samsung G7→G70D $799.99;
      Pimax Crystal Light→$899 w/ controllers; Sim-Lab triple mount→
      "Freestanding Vario" $259.
      **Discontinued — retire or remap:** MOZA ES (→ESX $139), FSR (→FSR2
      $649), SR-P (→SRP2 $149); Fanatec CSL brake kit (gone), V3 damper kit
      (refurb-only), Handbrake V1.5 (→V2 $229.99); Sim-Lab X1-Pro; NLR Wheel
      Stand DD (→Wheel Stand 2.0) + Traction Plus; GT Omega RS9; Thrustmaster
      TX (LE-only) + T-LCM (US-delisted).
      **Unverified prices:** Heusinkveld (EUR-only pages), Fanatec Formula
      V2.5, LG 27GP850, GT Omega Prime (FX-converted $1,130?), D-BOX 4250i
      (seeded $14,900 wrong — resellers ~$7,950), Xbox Series X (~$799.99).
      **Images still missing (10):** Meta Quest 3/3S (signed CDN — upload
      manually), plus the discontinued SKUs above.

- [ ] **Review the 126 draft products from the RSS gap import** (founders,
      in /admin — filter status draft): each has its source URL + what's
      unverified in `scripts/import/rss-gap/REVIEW.md`. Fix the row, flip to
      active (bulk bar works). The other 344 imported products went live
      directly; 4 spot-check discrepancies were already corrected.
- [ ] **Decide fate of the seeded test reviews** — `npm run db:seed-reviews`
      created 6 staff reviews under the `trophysim-team` account to test the
      builder-review layout. They're excluded from AggregateRating JSON-LD
      (Google policy) but still show in review lists and rating columns.
      Keep as labeled installer notes, or delete. **Now live in production** —
      6 reviews visible to real visitors, so this is a call worth making.

- [ ] **CAN-SPAM postal address** (founders) — **now time-sensitive.**
      Commercial email (price-drop alerts) legally needs a valid physical
      postal address in the footer. City-only "Austin, Texas" doesn't satisfy
      it — a PO box or the registered agent's address works. One-line change
      in `lib/email.ts` once decided.
      **Status Aug 10 2026: 2 live price alerts exist** (CSL DD target $349.00
      vs $349.95 current; 6-Sigma chassis target exactly at price). Neither
      fires yet — only because alerts fire strictly *below* target — but a
      sub-dollar price move on the CSL DD sends a real commercial email with
      a non-compliant footer. Decide before the next catalog price update.

## Admin dashboard (built Aug 10 2026)

`/admin/dashboard` — action queue, system health, compatibility data gaps,
leads, usage & billing, community. Backed by three new tables (`leads`,
`cron_runs`, `affiliate_programs`).

- [ ] **Add usage-panel credentials to Vercel prod env** — the billing panel
      renders "not configured" until all four are set:
      `OPS_VERCEL_TOKEN` (create in Vercel account settings → Tokens),
      `OPS_VERCEL_TEAM_ID`, `NEON_API_KEY` (Neon console → API keys),
      `NEON_PROJECT_ID` (= `frosty-wave-85432020`).
- [x] **Affiliate research sweep — DONE** (Aug 2026, 8-agent swarm over all 90
      programs): 38 ready to apply, 35 no program, 17 need more digging, 46 with
      a readable price feed. **56% of catalog MSRP ($164k of $295k) is now
      actionable.** Raw findings with per-field source URLs in
      `scripts/affiliate-research/`; applied via
      `scripts/apply-affiliate-research.ts`.
- [ ] **Work the application queue** (founders — `/admin/affiliates`, filter
      blockedOn=human): 38 rows ranked by exposure. Top: Trak Racer $33.7k,
      Fanatec $29.9k, Next Level Racing $17.2k, MOZA $14.1k, Sim-Lab $9.2k.
      **One CJ Affiliate signup covers four** (Dell, Alienware, Acer, Dayton
      Audio) — and Dell/Alienware are the same application, so merge those rows.
      **Ask at every signup: published cookie window vs the live tracking
      config.** Three brands disagree with themselves — Trak Racer publishes
      60d but its pixel says 30d; Sim-Lab US says 45d but its config says 7d
      last-touch; Simagic publishes nothing and its config says 7d.
- [ ] **Outreach on the no-public-program brands** — several are worth one
      email rather than more research: Gomez Sim Industries ($8.3k, Dallas —
      no currency/VAT friction), Advanced SimRacing ($8.2k, multi-brand NA
      retailer so one approval covers MOZA/Simucube/Heusinkveld/Ascher/
      BavarianSimTec/Sparco/D-BOX), Sigma Integrale ($17.4k, direct-only by
      design but ~$150k ASP), BavarianSimTec ($6.2k, runs unpublished creator
      codes), Simline (emits a hidden `?affp=` PrestaShop param).
- [ ] **Reach the big no-program brands via their distributors** — D-BOX
      ($14.9k, integrators only) is stocked by Sim-Lab, who run a public
      program; Conspit ($8.3k) distributes through Extreme Simracing and Trak
      Racer. Retailer relationships may cover more catalog than manufacturer
      ones.
- [ ] **Amazon Associates as its own task** — the answer for long-tail SKUs
      with no other path (HTC, Microsoft, Valve-adjacent, SimShield, Heusinkveld,
      NRG, Samsung monitors, Likeem). Brings PA-API 5.0, a real product API.
- [ ] **Build price-feed adapters** on the 46 readable feeds
      (`lib/configurator/price-feeds.ts`) — first-party endpoints are approved
      for price fetching (see CLAUDE.md), but note the currency traps: GT Omega
      returns GBP, Qubic EUR, SimXPro EUR, Simforge INR, Racewerk EUR.
- [x] **Dashboard is the admin landing page** — `/admin` is the dashboard; catalog moved to `/admin/catalog` (Aug 2026).
- [ ] **AUDIT EXISTING SPEC VALUES — deferred, agreed with Gray Aug 10 2026.**
      The gap report structurally **cannot see wrong values**, only missing
      ones, and the research swarm turned up concrete evidence that some
      stored values are wrong. Run a second swarm against products that
      already have values. Known leads:
      - **`psLicensed` is inverted between Fanatec product lines.** `CSL
        Steering Wheel Round 1 V2` = true but `ClubSport Steering Wheel
        Round 1 V2` = false; same for SPARCO GT; all three Podium rims are
        false. PlayStation resolves as `psReady(base) AND psLicensed(wheel)`,
        so a wrong `false` tells a PS5 customer the wheel won't work.
      - **One wheel is misflagged**: `ClubSport Steering Wheel Porsche 911
        GT3 R V2 for Xbox (Suede)` has `xboxLicensed: false` despite being an
        "for Xbox" SKU. Every other named-for-Xbox wheel is correct.
      - **Possible competitor-sourced value**: the Conspit GT-S `20 Nm`
        matches a spec sheet that appears to be Ready Set Sim's, not
        Conspit's. Check provenance (house rule: manufacturers only).
      - **Seeded cockpit defaults look manufactured** — every aluminium rig
        in `scripts/seed.ts` carries the same mount array on a neat 20/25/30
        ladder. Shape of a default, not of research.
      - **SimXPro `wheelbaseMount` looks incomplete** — the manufacturer
        table shows front-mount support for X80 and GT-RS that our rows
        don't carry.
      - **Trak Racer regional sites disagree** (`.ca` serves a stale chart:
        TR40S 8Nm vs current 10Nm). Our stored values were audited Aug 10 and
        match the CURRENT chart — but re-check after any future import.
- [ ] **Review 14 medium-confidence spec findings** held back from the Aug 10
      swarm (in `scripts/spec-research/*.result.json`, `confidence: "medium"`).
      Apply with `npx tsx --env-file=.env.local scripts/apply-spec-research.ts
      --apply --include-medium` once approved. The judgment calls: 6S-80 V2
      (page says both "up to 15 N/m" and "recommended for 5-10Nm"), GTR
      monitor stand (one page, triple and quad configs — our row carries the
      quad's MSRP and image), PXN PD HM (no `pxn` value exists in the
      ecosystem enum), and several "30Nm+" figures recorded as 30 where the
      manufacturer states a floor, not a ceiling.
- [ ] **Decide whether `torqueRatingNm` should count toward expected
      coverage.** Most cockpit brands (GT Omega, Racing Cockpits, Sims by
      Racers, Advanced SimRacing) publish no torque rating at all — Advanced
      SimRacing publishes one for its cheaper F-Aero but not the ASR 3, which
      looks deliberate. If the industry won't state it, the dashboard will
      flag those rows forever and the panel gets ignored. Options: drop the
      key from the coverage set, or track "manufacturer declines to state"
      as distinct from "not researched yet".
- [ ] **Add `pxn` to the ecosystem enum** (`lib/configurator/specs.ts`
      `ECOSYSTEMS`) — PXN pedals and bases have a native RJ11 link the enum
      can't express, so they're recorded as `universal` on the USB path only.
      Same class of gap as the `maxScreens` `["1","3"]` bug fixed Aug 10.
- [ ] **Pick one convention for `ecosystem` on USB pedals.** Heusinkveld's
      four sets leave it blank; VRS, Sim-Lab and Racewerk use `universal` for
      the identical situation. `pedalAddonMatch` in `rules.ts` reads the field
      regardless of `connection`, so blank vs `universal` is a behavioural
      difference, not cosmetic.
- [x] **Fill the compatibility spec gaps** — 63 high-confidence values written
      Aug 10 2026 from a 7-agent research swarm (manufacturer sources only,
      every value validated against its category's own option list, gaps only,
      never overwriting). Pedals 17→1 incomplete, monitor mounts 8→1, wheels
      and 5 other categories now fully covered; cockpits 49→43 (see the
      `torqueRatingNm` item above for why that one is structurally hard).
      Superseded item follows:
- [x] **Fill the compatibility spec gaps** surfaced by the dashboard — the
      engine silently can't reason about products missing load-bearing keys.
      Worst first: cockpits (49/73 missing torque rating / wheelbase mount /
      seat-included), pedals (17/39 missing ecosystem), wheels (11/100 missing
      PS or Xbox licensing — that one breaks console platform resolution).

## Observability follow-ups (post-launch, Aug 2026)

Instrumentation shipped with the launch; these are the reads it enables.

- [ ] **Confirm PostHog is actually receiving events** — error tracking and
      Web Vitals were verified as *shipped* (capture code in the prod bundle,
      boundary renders correctly) but never confirmed as *arriving*. Trigger
      an error in prod and look for `$exception` in PostHog.
- [ ] **Read the first week of real-user Web Vitals** (LCP/CLS/INP) before any
      further perf work — the Aug 2026 pass was measured with curl and a local
      browser, not real devices. This decides whether anything else is worth
      chasing.
- [ ] **Review `hydration_mismatch` events** — the flaky React #418 on
      `/builder?list=` (see Polish) reports URL, first-visit flag, referrer,
      and nav type from real occurrences. The pattern across them is the lead.
- [x] **Error alerting — already covered** (Gray, Aug 2026): PostHog pages a
      Slack channel and opens GitHub issues. No extra alerting needed. The
      remaining gap is *cron liveness* — a silent no-run produces no error to
      alert on, so surface last-run status somewhere (admin dashboard).
- [ ] **Deep category pages aren't crawlable** — the choose-table pager uses
      `router.replace` buttons, so ~190 products past rank 25 have no
      crawlable internal link (the sitemap covers them meanwhile). Cheap fix:
      make Prev/Next real `<Link>` anchors. Proper fix: path-based pagination
      at `/parts/[category]/page/[n]` with its own ItemList slice.
- [ ] **~18 `console.error` sites in `app/admin/actions.ts`** are not wired to
      `reportError` — left deliberately until they prove noisy.

## SEO roadmap (post-launch, to fight in Ready Set Sim's league)

On-page foundation shipped Aug 2026 (category buying guides, keyword
titles/h1s, live-count descriptions, breadcrumbs, related-category links —
single source: `lib/configurator/category-copy.ts`). Next, in priority order:

- [ ] Head-to-head comparison pages ("Fanatec CSL DD vs MOZA R9") — indexable
      editorial on the compare engine with a verdict paragraph. Highest-intent
      queries; do 5–10 first.
- [ ] "Best X under $Y" roundups per category/budget on the guides system.
- [ ] Ecosystem hub pages (Fanatec/MOZA compatibility explained — prose from
      the `rules.ts` knowledge nobody else renders).
- [ ] Category-page FAQ blocks + FAQPage schema (single-source per house rule).
- [ ] E-E-A-T: byline guides to Mark/Gray, link Person schema, dateModified.
- [ ] Local install landing content (Austin/Dallas/Houston/San Antonio —
      near-zero competition, converts directly).
- [ ] Community-build title nudges (descriptive titles at publish time).
- [ ] Digital PR: a price-trends data piece from `price_points`; pitch to sim
      racing YouTubers/newsletters for links.
- [ ] Glossary cluster (direct drive, load cell, FOV …) interlinked with
      categories.
- [ ] Search Console: resubmit sitemap post-launch; OG re-screenshots for the
      parts routes.

## Polish (not blocking)

- [ ] Hydration mismatch (React #418) on `/builder?list=<code>` — prod
      builds only, plain `/builder` clean, self-recovers via client
      re-render so users see correct content. Found during the React
      Compiler A/B (Aug 2026); reproduces with the compiler off too.
      **Hunt result: FLAKY, not deterministic** — fired twice on first
      visits, then never again under identical conditions (fresh tab,
      cleared storage, cold server, both builds), so it's a timing race,
      not a content mismatch. `hydration_mismatch` telemetry is armed in
      `posthog-provider.tsx` (exact URL, first-visit flag, nav type) —
      review that event in PostHog once real traffic accumulates; the
      URL/timing pattern across occurrences is the next lead.
- [ ] Business phone number (`telephone` in `organizationJsonLd()`).
- [ ] Founder headshots (`public/founders/*.jpg` + `personJsonLd()` image).
- [ ] Dylan's title — "Co-founder & CDO" needs Mark's confirmation.
- [ ] Privacy policy + Terms of Service attorney review (both drafted
      in-house; ToS liability cap and governing-law sections especially).

## Projects

- [x] **Community features — COMPLETE** (Aug 2026): Guides, Completed Builds
      gallery (publish/unpublish + admin moderation), part reviews, comments
      with single-level replies, votes, reports, profiles, and build photos
      on **Vercel Blob** (Gray's provider call; store `trophysim-photos`,
      max 6/build, owner-gated uploads, admin delete). Photo moderation is
      manual: report button + owner/admin delete.
- [x] **Seed the first guides** — done Aug 2026 via `npm run db:seed-examples`
      (idempotent): three tier guides (Trophy Premium / Max / Ultra, slugs
      `trophy-*-build`) + three example gallery builds, all parts lists
      verified compatible before insert. Founders: review/edit the copy in
      `/admin/guides` whenever — the script won't overwrite `publishedAt`.

- [ ] **Price history tracking** — infra built Aug 2026: `price_points`
      snapshots (on offer edits + nightly cron at `/api/cron/price-sync`,
      manual via `npm run price:snapshot`; first 70 points recorded),
      product-page chart + lowest-in-90d badge, price-drop email alerts with
      unsubscribe. `CRON_SECRET` is in Vercel prod env (cron activates on
      next main deploy). **Remaining:** affiliate feed adapters in
      `lib/configurator/price-feeds.ts` once program signups land (no
      scraping — feeds/APIs only).

- [x] **Parts Configurator — v1 LAUNCHED** (Aug 5 2026, PR #1, 105 commits):
      builder, all-parts + category + product pages, compare, guides, gallery,
      reviews/comments/votes, price history, admin catalog (search/sort/
      pagination/bulk actions), Google OAuth. See `CONFIGURATOR.md`. Shipped
      since: PostHog error tracking + error boundaries (PR #2), DB frugality
      and network cuts (PR #3), React Compiler (PR #4), hydration telemetry
      (PR #5). Remaining: catalog freshness pass (above), affiliate signups.

## Done (Aug 2026)

- [x] End-to-end production form test — verified working; the first real lead
      came through the form.
- [x] Google Search Console configured, sitemap submitted.
- [x] `trophysimsolutions.com` → `www.trophysim.com` 301 redirect.
- [x] Lighthouse audit — deliberately skipped; performance is good enough.
- [x] Logo — settled. No redesign incoming; the hex-cup mark + wordmark
      lockup is the brand for the foreseeable future.
