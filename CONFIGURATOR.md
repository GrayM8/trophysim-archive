# Parts Configurator — spec (as built)

PC Part Picker, but for sim racing gear. Three jobs: **public SEO surface**,
**sales-assist tool**, and **affiliate revenue**. A completed build doubles as
a quote request into the existing contact pipeline — *they monetize the buy;
we monetize the build.*

Built Aug 2026. This document is the feature-level spec; `CLAUDE.md` holds the
implementation rules and file-level architecture.

## Standing decisions (Gray)

- Same repo as the marketing site. **URLs**: `/builder` + `/parts/...` — the
  original `/configurator` prefix was dropped.
- Public from day one; also used internally as a sales-assist tool.
- Prices shown (MSRP + vendor offers where they exist). Install pricing stays
  quoted, never listed.
- Console (PS5/Xbox) compatibility modeled from day one.
- Admin UI for catalog entry from day one — founders handle input.
- **better-auth**, self-hosted (managed auth vetoed). Email verification is
  **6-digit OTP codes, never magic links**.
- **Neon Postgres** + **Drizzle ORM**.
- Catalog data is sourced from **manufacturers** — never scraped from
  competitors, never copied descriptions. Prices come from affiliate feeds or
  APIs only.
- Never add AI co-author trailers to commits.

## Public surface

| Route | Purpose | Indexable |
|---|---|---|
| `/builder` | The build tool: PCPP-style table, live compatibility banner, running total, permalink bar, exports, local history | yes |
| `/parts` | All-parts index — search, category/stock filters, sortable columns, pagination | yes |
| `/parts/[category]` | The choose experience: spec-derived columns, brand/price/spec filters, compatibility filter on by default, compare checkboxes, buying-guide prose | yes |
| `/parts/[category]/[slug]` | Product page: specs, build-fit widget, vendor offers (FTC disclosure), price history, reviews | yes |
| `/list/[code]` | Deterministic parts-list permalink — unowned, immutable | no |
| `/builds/[slug]` | Owned build permalink — social, publishable to the gallery | when published |
| `/builds` | Community gallery (Newest / Top) | yes |
| `/guides` + `/guides/[slug]` | Admin-curated tier builds, cross-linked to `/services` | yes |
| `/compare` | 2–4 same-category parts side by side | no |
| `/watchlist` | Price-watch management (account-only) | no |
| `/u/[username]` | Public profile: published builds + recent reviews | no |
| `/admin/*` | Gated portal (role `admin`) | no |

**Two kinds of parts list.** `/list/[code]` is *content-addressed*: the code
encodes the parts themselves, so the same list always produces the same URL and
no database row exists. `/builds/[slug]` is *owned*: one user, with a title,
description, photos, comments, and votes. Two people with identical rigs get
one shared list URL and two separate build pages.

## Compatibility engine

Pure TypeScript (`lib/configurator/rules.ts`); the facts live in the database
as typed spec fields per category. Verdicts are PCPP-style: **incompatible**
(hard block), **warning**, **note**.

- Wheel ↔ base ecosystem and quick-release matching, including universal hubs.
- **Adapter-aware**: an adapter in the build downgrades a conflict to a note;
  one merely available in the catalog softens it to a warning naming the part
  (linked in the message); none at all stays incompatible.
- Base-connected peripherals (pedals/shifter/handbrake) vs. base ecosystem,
  with USB-conversion adapters as an escape hatch.
- **Bundles and integrated wheels**: bases that ship with a wheel or pedals
  mark those slots as covered; bases with a fixed wheel hard-block a separate
  wheel.
- Cockpit torque rating vs. base torque; mounting-pattern intersection.
- Seat / monitor-mount inclusion, motion-system rigidity requirements,
  triple-screen mount capacity, haptics amplifier needs.
- Console support as an intersection across the build (PlayStation needs a
  licensed base *and* wheel; Xbox can come from either).

Every `incompatibility_hit` is a PostHog event — the confusion data is product
research.

## Data model

- `categories` — spec-field definitions (`specFields` jsonb) drive both the
  admin forms and the public filters. Canonical defs in
  `lib/configurator/specs.ts`; **spec keys are load-bearing**.
- `brands`, `products` — status (draft/active/discontinued), MSRP, image,
  platforms, `specs` jsonb, plus `numId` (compact serial used only by the
  list-code codec).
- `offers` — product ↔ vendor: URL + affiliate params, price, inStock.
- `price_points` — one snapshot per (product, vendor, UTC day); MSRP tracked as
  vendor `"MSRP"`. `price_alerts` — account-only price watches.
- `builds`, `build_photos`, `build_votes`, `comments`, `reviews`, `reports`,
  `guides`.
- better-auth tables (`user`, `session`, …) — `role` gates the admin portal;
  `username` is a permanent public handle.

## Admin

`/admin`, gated on `role === "admin"` (server actions re-check independently):
catalog table with search/sort/thumbnails/pagination/bulk actions; product
form with auto-generated slugs, availability checking, and Blob image upload;
brands; guides; and moderation tabs for the published gallery and the flagged-
content queue. **Moderation lives only in the admin portal** — public pages
render no admin controls.

## Revenue & funnel wiring

- Affiliate links per offer with `rel="sponsored nofollow"` + FTC disclosure
  and `affiliate_clicked` tracking. Program signups still pending.
- "Get this built" → the contact form with `?source=configurator` and the parts
  list (and build slug, when saved) attached to the internal lead email.
- PostHog funnel: `part_added` → `incompatibility_hit` → `build_completed` →
  `build_saved` → `quote_requested` / `affiliate_clicked`.

## Status

Phases 1–6 shipped: foundation, public catalog, builder, revenue wiring,
accounts, and community (photos, comments, reviews, votes, reports, profiles).
Catalog stands at 555 products / 90 brands / 17 categories.

**Open:** affiliate program signups (unlocks real vendor offers and the feed
adapters in `lib/configurator/price-feeds.ts`), founder review of the draft
import queue (`scripts/import/rss-gap/REVIEW.md`), and the SEO roadmap in
`TODO.md`.
