# Parts Configurator — working spec

PC Part Picker, but for sim racing gear. Lives at `trophysim.com/configurator`
in this repo. Three jobs from day one: **public SEO surface**, **sales-assist
tool**, and **affiliate revenue**. A completed build doubles as a quote
request into the existing contact pipeline.

## Decisions (Aug 2026, Gray)

- Same repo, route prefix `/configurator` (working name — rename is cheap).
- Public from day one; also used internally as a sales-assist tool.
- Prices shown (hardware MSRP + vendor offers). Install pricing stays quoted.
- Console (PS5/Xbox) compatibility modeled from day one.
- Admin UI for equipment entry from day one — Gray, Mark, and Dylan handle
  initial catalog input.
- Auth from day one via **better-auth** (self-hosted; Gray vetoed managed
  auth like Clerk). Admin-only logins in v1 — no public signup; anonymous
  public builds with shareable permalinks.
- **Neon Postgres** via Vercel Marketplace integration + **Drizzle ORM**.
- Never add AI co-author trailers to commits (standing rule, all repos).

## Public surface (URLs finalized Aug 2026)

- `/builder` — the builder: PCPP-style table (Component / Selection / Base /
  Availability / Price / Where), live compatibility banner, running total,
  shareable permalink, "Get this built" CTA.
- `/parts/[category]` — the category page IS the choose experience: filterable
  product table (spec-derived columns, brand/price/spec filters, compatibility
  filter on by default), indexable for SEO. No `/parts` index — the Products
  mega-menu (category tiles) in the sub-nav is the entry point.
- `/parts/[category]/[slug]` — product page: image header, specs, build-fit
  widget, vendor offer table with affiliate links (FTC disclosure), related
  parts.
- `/builds/[slug]` — shared build permalink (noindex).
- `/admin` + `/admin/login` — gated admin (products, brands, offers).

SEO: ISR static pages, Product + Offer JSON-LD (price rich results),
BreadcrumbList/ItemList, canonical() reuse, per-product/build OG images,
sitemap expansion.

## Compatibility engine

Rules engine in TypeScript; facts in the database. Typed spec fields per
category drive declarative checks:

- Quick-release / hub pattern matching (wheel ↔ base).
- Ecosystem lock-in (Fanatec/Moza/Simagic wheels ↔ same-brand bases).
- Mounting patterns (base/pedals ↔ cockpit; seat rails).
- Console support as an intersection across the build (incl. inherited
  rules, e.g. PlayStation licensing via base + wheel combo).
- Budget checks: power, USB ports, torque vs rig rigidity rating.
- Verdict levels: **incompatible** (hard block), **warning**, **note** —
  PCPP-style.

Every `incompatibility_hit` is a PostHog event — the confusion data itself
is product research.

## Data model (sketch)

- `categories` — slug, name, sort, spec definitions (drives admin forms).
- `brands`
- `products` — brand, category, name, slug, status, images, msrp, platform
  matrix, typed hot-path spec columns + JSONB for the long tail.
- `offers` — product ↔ vendor: URL + affiliate params, price, inStock,
  lastChecked. Manual entry first; shaped so a price-sync job can automate
  later.
- `builds` — slug, items, created, source/utm.
- better-auth tables (user, session, …) — admin role, invite/seed only.

## Admin

`/configurator/admin` (better-auth gated, admin role): CRUD for brands,
products, specs, images, offers/prices; category-driven dynamic spec forms;
build browsing. Founders-only in v1.

## Revenue & funnel wiring

- Affiliate links per offer (Fanatec, Moza, Sim-Lab, Amazon, … — programs to
  be signed up for) with click tracking (`affiliate_clicked` + vendor).
- "Get this built" → existing contact form with `?source=configurator` and
  the build slug attached to the lead email.
- PostHog funnel: `configurator_opened` → `part_added` →
  `incompatibility_hit` → `build_completed` → `affiliate_clicked` /
  `quote_requested`.

## Phasing

1. **Foundation** — Neon + Drizzle schema, better-auth with admin seed,
   admin CRUD, core categories/brands seeded.
2. **Public catalog** — category + product pages, SEO/JSON-LD, sitemap.
3. **Builder** — compatibility engine, build state, permalinks, price totals.
4. **Revenue wiring** — affiliate links + disclosure, quote CTA integration,
   PostHog funnel, OG images.
5. **Accounts (done Aug 2026)** — public signup with 6-digit OTP email
   verification (no magic links), nav account menu, saved builds on
   `/account`, `?next=` login redirects, forgot-password via OTP.
6. **Community (next)** — upload completed builds with photos, comments on
   builds, part reviews. Prerequisite: **Vercel Blob store** for images
   (Gray provisions; `BLOB_READ_WRITE_TOKEN`). Needs moderation posture
   (admin delete + report button minimum) before anything user-generated
   goes public.

## Prerequisites

- [x] Vercel CLI installed + linked (`graymarshall-projects/trophy-site`).
- [x] Neon provisioned via Vercel integration (`neon-aqua-jacket`), env pulled.
- [x] Schema pushed + catalog seeded (10 categories, 17 brands, 70 products).
- [ ] `BETTER_AUTH_SECRET` added to Vercel production env (Gray — it's in
      `.env.local` only; run `vercel env add BETTER_AUTH_SECRET production`).
- [ ] Admin accounts created (`npm run admin:create -- <email> <password>`).
- [ ] Affiliate program signups (per vendor, can trail the build).
