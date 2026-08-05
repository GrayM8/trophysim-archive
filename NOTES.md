# TrophySim site — open assumptions & follow-ups

## Competitor watch: Ready Set Sim (readysetsim.com) — recon Aug 2026

Self-described "The PCPartPicker for sim racing" and "The Original Sim Rig
Builder." Claims ~194K rigs configured. Surface: Sim Rig Builder (17 part
slots incl. Motion/Haptics/VR/Complete Kits; multi-vendor price dropdowns
incl. Amazon; adapter-aware compatibility warnings; "Find best prices"
summary; multi-region), Simfigurator™ (AI quiz → recommended build), MySim
(community builds w/ likes/comments), Resources guides, Sim Center Finder,
SimRacing Expo 2026 promo. Monetization is evolving fast: affiliate →
**own store + "New USA Distributor"** (VRS et al., branded prebuilt PCs) →
**"RSS Used Marketplace" coming soon** (preowned gear, seller fees). Their
about page still claims "We don't sell hardware" — stale since the store
launch. Community posts on homepage were ~1y old.

What they have that we don't: AI quiz, multi-vendor best-price comparison,
used marketplace (soon), scale/brand. What we have that they can't easily
copy: **the install/calibration service layer** ("Get this built" → local
quote), price history + drop alerts, part reviews, tier-linked guides,
Texas physical presence. They monetize the buy; we monetize the build.
(Adapter-aware compat + full category taxonomy: matched Aug 2026.)

**Catalog gap CLOSED Aug 4 2026** — the RSS gap import (91-agent workflow;
`scripts/import-rss-gap.ts`, data in `scripts/import/rss-gap/`) took us from
86 to **555 products / 90 brands** (429 active + 126 draft awaiting founder
review). Their live sitemap that day: 603 products (their 823 in the earlier
recon included since-removed listings). All specs/prices/images sourced from
manufacturers; their site used for name-level inventory only.

**Original recon (Aug 2026): 823 products vs our 86.**
Per category (theirs → ours): wheel 139→9, cockpit 97→11, pedals 91→10,
monitor-stand 61→3, wheelbase 48→23, seat 48→2, shifter 26→4, monitor
24→4, accessory 22→1, motion 13→3, complete-kit 12→(guides), haptic 11→2,
button-box 10→1, handbrake 6→2, VR 5→3, PC 3→2. Biggest gaps by likely
build impact: wheels, pedals, cockpits, seats, monitor mounts. Their
product pages are server-rendered (name/brand/price/specs in HTML), so a
polite name-level inventory pass is feasible on demand — but source our
own catalog data from MANUFACTURERS (specs/images/prices), never copy
their descriptions/database wholesale.

A working scratchpad. Each item is something I (Claude) made an assumption about
or left for Mark/Gray to revisit. Trim entries as they're resolved.

## Mark's confirmed product specs (April 2026)

- **Tier names are now confirmed:** Trophy Premium / Trophy Max / Trophy Ultra.
- The "Most popular" badge is on Trophy Max (was on Podium, same slot).
- Mark's docs position primarily B2B but we're keeping dual audience on the
  site for now — confirm with Mark later.
- Instagram page is live. Logo is settled — no redesign incoming; the current
  hex-cup mark + wordmark lockup is the brand for the foreseeable future
  (Gray, Aug 2026).
- Price ranges from Mark's spec sheet are **NOT** shown on the site (per the
  Website Vision exclusion of pricing) — internal only.

## SEO follow-ups (need from Mark/Gray)

- **Real street address.** LocalBusiness schema currently uses Austin city only
  (no street). Once there's a usable address, update `lib/seo.ts` →
  `organizationJsonLd()` → `address.streetAddress`. Caution: Google Business
  Profile rejects PO boxes and unstaffed virtual offices/mailboxes — the
  earlier virtual-mailbox idea would risk GBP suspension. The right shape for
  us is a Service-Area Business listing (real address for verification, hidden
  from public). See TODO.md for the plan.
- **Business phone.** No phone yet. Add `telephone` field to the same schema
  once provisioned. Could be a Google Voice number to start.
- **Founder headshots.** Person schema `image` field currently uses the
  TrophySim favicon as a placeholder. When real headshots exist, drop them at
  `public/founders/mark.jpg` and `public/founders/gray.jpg` and update the
  `image` field in `lib/seo.ts` → `personJsonLd()`. Real face photos are a
  significant E-E-A-T trust signal.
- **OG images** are now static hero screenshots per route
  (`app/**/opengraph-image.png`); the old dynamic `lib/og.tsx` template is
  gone. Regenerate the screenshots when the hero design changes materially —
  the Aug 2026 hero redesign qualifies once it ships (tracked in TODO.md).
- **Person `knowsAbout`.** Could enrich each founder schema with topical
  expertise tags (sim racing, force-feedback calibration, telemetry, etc.)
  in `lib/founders.ts`. Helps niche topical relevance.
- **Person `hasOccupation`.** More granular than `jobTitle`. Worth adding
  alongside any future expansion of the About page.

## Dylan Foley — remaining follow-ups

- **Title**: currently set to "Co-founder & CDO" — Mark to confirm.
- **Photo**: Person schema `image` field defaults to the favicon until
  headshots exist (applies to all founders).

## Brand assets

- **Logo is settled.** The hex-cup raster mark (`public/logo_ch.png`) + type
  wordmark lockup in `components/brand/logo.tsx` is the brand for the
  foreseeable future — no redesign incoming. A vector/SVG version would still
  be nice for crispness at large sizes, but nothing is blocked on it.
- **Favicon** is the static `app/icon.png` (same hex-cup mark).
- **OG images** are static per-route hero screenshots (see SEO follow-ups).

## Copy

- **Hero headline** (Aug 2026 redesign): "Turnkey racing simulators,
  delivered." — approved by Gray. "Championship standard, delivered." remains
  the brand tagline elsewhere (e.g. /showcase).
- **Differentiators** — I lean lightly on "LSR pedigree." Mark, confirm how
  publicly we want to invoke LSR (Longhorn Sim Racing?) on a marketing page.
- **FAQ answers** — service area, brand-agnostic claim, install duration were
  drafted conservatively; worth a periodic fact-check as ops mature.
- **Two-audience copy** — I refer to enterprise clients as "teams, training
  facilities, and enterprise clients." Edit if there's a preferred phrasing.

## Infrastructure

- **Resend** is provisioned and verified in production — the form was tested
  end-to-end and delivered the first real lead (Aug 2026). Without
  `RESEND_API_KEY` the action still degrades to a "logged locally" success
  path for local dev.
- **Zoho** is configured for `@trophysim.com` per Gray. Resend sends via the
  `notify.trophysim.com` subdomain with `noreply@notify.trophysim.com` as
  the from address.
- **Email routing** in `lib/site.ts`:
  - `email.contact` (`mark@trophysim.com`) is the public-facing address shown in
    the footer, contact sidebar, privacy policy, and mailto links.
  - `email.notifyTo` is the primary form recipient (Mark).
  - `email.notifyCc` includes Gray and Dylan Foley (`dylan@trophysim.com`,
    business side, joined April 2026).
- **Vercel** is live on `www.trophysim.com`; `trophysimsolutions.com` 301s to
  it, and the sitemap is submitted in Google Search Console.

## Brand logos in the marquee

- The home-page marquee (`components/sections/brands-marquee.tsx`) renders
  brand logos from `public/brands/*.svg` and **falls back to a Barlow
  wordmark when the SVG is missing.** Today the directory is empty, so
  every brand renders as a wordmark — drop SVGs in to swap them in one at a
  time. See `public/brands/README.md` for filenames + sources.
- Trademark posture: nominative fair use. Today the marquee renders only
  brand *names* in our own typeface (wordmarks), which is unambiguously fair
  use. The previous "no formal partnerships implied" caption has been
  removed at Gray's request. **Before dropping real SVG logos into
  `public/brands/`,** revisit this — consider adding a line to the footer
  fine print (or somewhere off the marquee itself) so the disclaimer isn't
  load-bearing on the section that displays the marks.
- If a vendor ever objects, delete the SVG and the wordmark returns.
- All logos render in `currentColor` (titanium by default, gold on hover),
  so prefer monochrome SVGs without baked fills.

## Stack notes

- shadcn was initialized with the `base-nova` preset (the new shadcn default
  for v4 / Tailwind v4). The base-nova components use **base-ui** primitives,
  not radix — props differ in places. Notably:
  - `Button` does **not** support `asChild`. Use `buttonVariants()` with a
    plain `<Link>` when you need a styled link (see `components/nav.tsx`).
  - `Accordion` does **not** take `type="single" collapsible`; single mode is
    the default. See `components/sections/faq.tsx`.
- The contact form uses **native** `<select>` and `<input type="radio">`
  elements rather than the shadcn `Select`. That keeps the form data
  posting cleanly to the server action without extra client wiring.
- Dark-mode toggle lives in the nav (`components/theme-toggle.tsx`), layered
  on a `prefers-color-scheme` SSR fallback.
- `next/font` loads Barlow and Barlow Condensed at the layout level and
  exposes them as `--font-sans` and `--font-display`. Heading elements pick
  up the display font globally via `app/globals.css`.

## Verification snapshot (last green build)

- `npx next build` → clean, all routes static.
- `npx eslint .` → 0 errors, 0 warnings.
- All routes return 200 from `next dev`:
  `/`, `/services`, `/about`, `/contact`, `/privacy`, `/showcase`,
  `/sitemap.xml`, `/robots.txt`.
- Homepage HTML contains `application/ld+json`, `og:title`, `og:image`,
  `og:description`, `twitter:card`.
