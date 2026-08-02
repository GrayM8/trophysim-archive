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

- [ ] **Community features** (uploads/comments/reviews — the reason accounts
      exist). Blocked on: Vercel Blob store for photos (Gray provisions →
      `BLOB_READ_WRITE_TOKEN`). Then: completed-build uploads with pictures,
      comments on builds, part reviews, with admin moderation tools.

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
