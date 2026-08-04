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
- [ ] **Regenerate OG screenshots** (`app/**/opengraph-image.png`) once the
      hero redesign ships — the current ones picture the old hero.

## Polish (not blocking)

- [ ] Business phone number (`telephone` in `organizationJsonLd()`).
- [ ] Founder headshots (`public/founders/*.jpg` + `personJsonLd()` image).
- [ ] Dylan's title — "Co-founder & CDO" needs Mark's confirmation.
- [ ] Privacy policy attorney review.

## Projects

- [x] **Community features — COMPLETE** (Aug 2026): Guides, Completed Builds
      gallery (publish/unpublish + admin moderation), part reviews, comments
      with single-level replies, votes, reports, profiles, and build photos
      on **Vercel Blob** (Gray's provider call; store `trophysim-photos`,
      max 6/build, owner-gated uploads, admin delete). Photo moderation is
      manual: report button + owner/admin delete.
- [ ] **Seed the first guides** — Gray/Mark/Dylan: build the three tier
      builds (Trophy Premium / Max / Ultra) in the builder while signed in,
      save each, then create guides from the slugs in `/admin/guides`.

- [ ] **Price history tracking** — infra built Aug 2026: `price_points`
      snapshots (on offer edits + nightly cron at `/api/cron/price-sync`,
      manual via `npm run price:snapshot`; first 70 points recorded),
      product-page chart + lowest-in-90d badge, price-drop email alerts with
      unsubscribe. **Remaining:** Gray adds `CRON_SECRET` to Vercel env
      (cron activates on next main deploy); affiliate feed adapters in
      `lib/configurator/price-feeds.ts` once program signups land (no
      scraping — feeds/APIs only).

- [ ] **Parts Configurator** — PC Part Picker, but for sim rig equipment.
      Scoped and greenlit — see `CONFIGURATOR.md` for the working spec,
      decisions, and phasing. Blocked on: Vercel CLI + Neon provisioning
      (Gray), then build begins.

## Done (Aug 2026)

- [x] End-to-end production form test — verified working; the first real lead
      came through the form.
- [x] Google Search Console configured, sitemap submitted.
- [x] `trophysimsolutions.com` → `www.trophysim.com` 301 redirect.
- [x] Lighthouse audit — deliberately skipped; performance is good enough.
- [x] Logo — settled. No redesign incoming; the hex-cup mark + wordmark
      lockup is the brand for the foreseeable future.
