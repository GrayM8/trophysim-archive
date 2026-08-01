# TODO — task board

Replaces the Notion Website Task Board (Notion retired, August 2026). Source of
truth for what's done and what's pending. Check items off as they land.

## Open

- [ ] **Google Business Profile** — investigating. No staffed office. Gray +
      Dylan are moving into a north-campus house; it could serve as the
      verification address via a Service-Area Business listing (real address
      for verification, hidden from public display, service areas listed
      instead). GBP rejects PO boxes and unstaffed virtual offices, so the
      old virtual-mailbox idea is out. Decide after the move; only put an
      address in `lib/seo.ts` if we're comfortable making it public.
- [ ] **Regenerate OG screenshots** (`app/**/opengraph-image.png`) once the
      hero redesign ships — the current ones picture the old hero.

## Polish (not blocking)

- [ ] Business phone number (`telephone` in `organizationJsonLd()`).
- [ ] Founder headshots (`public/founders/*.jpg` + `personJsonLd()` image).
- [ ] Dylan's title — "Co-founder & CDO" needs Mark's confirmation.
- [ ] Privacy policy attorney review.

## Projects

- [ ] **Price history tracking** — phase 1: `price_points` snapshot table
      written on every offer create/update (history starts when recording
      starts — do this early). Phase 2: nightly Vercel Cron pulling
      sanctioned price data (affiliate network feeds first, PA-API/retailer
      APIs second; avoid scraping). Phase 3: product-page price chart +
      "lowest in 90 days" badges. Phase 4: price-drop email alerts (lead
      capture / future accounts driver).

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
