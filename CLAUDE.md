# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Local dev server (http://localhost:3000)
npm run build      # Production build (Turbopack)
npm run start      # Serve production build
npm run lint       # ESLint (run as: npx eslint .)
```

## Branch Workflow

- **`dev`** — working branch. Push freely; Vercel skips builds via `ignoreCommand` in `vercel.json`.
- **`main`** — production. Every push triggers a Vercel build + deploy.
- Fast-forward only: `git checkout main && git merge dev --ff-only && git push && git checkout dev`
- Don't push to `main` without explicit go-ahead from the user.
- Keep commits brief, milestone-based. No co-author trailers.

## Architecture: Single Source of Truth

All content lives in plain TypeScript modules under `lib/`, consumed by **both** visible React components AND SEO JSON-LD schemas. This prevents schema/content drift, which Google penalizes (especially for FAQ schemas).

| Module | What it holds | Consumed by |
|---|---|---|
| `lib/site.ts` | Site identity, domains, nav + `footerNav` link groups, social links, email addresses | Nav, footer (which also lists part categories from `CATEGORY_DEFS`), layout metadata, all schema generators |
| `lib/tiers.ts` | Trophy Premium / Max / Ultra specs (`shortBullets` for home teaser, `detailedBullets` for services) | `package-teaser.tsx`, `package-tiers.tsx`, `serviceJsonLd()` |
| `lib/faq.ts` | FAQ entries as `{ question, answer }` (plain text, no HTML) | `faq.tsx` accordion, `faqJsonLd()` |
| `lib/founders.ts` | Mark + Gray identity (name, jobTitle, linkedin, alumniOf) | About page founder cards, `personJsonLd()` |
| `lib/seo.ts` | Schema generators + `canonical()` URL helper | Layout (Org + WebSite), services page (FAQ + Service ×3), about page (Person ×2) |
| `lib/schemas.ts` | Zod contact form schema + budget/audience enums | `actions.ts` (validation), `contact-form.tsx` (field rendering) |
| `lib/configurator/category-copy.ts` | Per-category buying-guide prose, related-category map, /parts + /builder intros, spec-derived title phrases | Category/product/hub/builder pages (SEO content — edit copy HERE, never inline in pages) |

**When updating content (tier names, FAQ answers, founder details), edit the `lib/` module — not the component.** The component and the schema both import from the same source.

OG images are static per-route files (`app/**/opengraph-image.jpg`, JPEG ~60 KB — keep them under ~100 KB so unfurlers don't time out), not generated at build time. They are **no longer hero screenshots**: `scripts/og/generate-cards.mjs` renders a purpose-built card per route (headline + tagline + three stats over a scrimmed photo), so a hero tweak no longer silently staleness-rots every social preview. Copy lives in that file's `ROUTES` array — add a route there, follow the capture recipe in its header comment, and downscale to exactly 1200×630. Numbers on a card must match what the site itself publishes (the parts count is `numberOfItems` in the `/parts` JSON-LD — **active** products; an earlier draft said 555, which counted unpublished drafts).

**Next REPLACES a parent `openGraph` object — it does not merge it.** A page writing its own `openGraph: { title, description, url }` therefore inherits no image, and the root `app/opengraph-image.jpg` file convention does not reach down into that segment either. That page then unfurls with no preview image anywhere. Every configurator route, `/privacy` and `/terms` were in that state until Aug 2026. **Any new page with its own `openGraph` block must spread `ogImage` from `lib/seo.ts`** (`openGraph: { ...ogImage, title, … }`); pages that carry a real image of their own — build covers, product photos — fall back to it rather than to nothing. The four routes with their own card file must NOT spread it. Never hand-write `width`/`height` alongside an `opengraph-image.jpg`: the file convention derives them from the file, which is how the stale `height: 600` on a 630 px image survived so long. Per-route alt text goes in an `opengraph-image.alt.txt` sibling.

## Schema Cross-Linking

All JSON-LD schemas reference a single Organization entity via `@id`:
```
{siteUrl}/#business  →  ProfessionalService (root layout)
```
Service schemas use `provider: { "@id": ".../#business" }`. Person schemas use `worksFor: { "@id": ".../#business" }`. This lets Google consolidate all E-E-A-T signals into one entity graph.

`app/sitemap.ts` is generated from the DB (static pages + `/parts` + categories + active products + published guides/builds, `revalidate = 3600`); noindex routes (compare, profiles, auth, showcase, unpublished builds) stay out. The root layout sets `title.template` — page metadata must NOT append "| TrophySim" itself.

## CSS / Theming

- **Tailwind CSS v4** with CSS-first config via `@theme inline` in `app/globals.css`.
- **Brand tokens** as CSS custom properties: `--brand-gold`, `--brand-gold-soft`, `--brand-amber`, `--brand-carbon`, `--brand-titanium`, `--brand-ivory`. Exposed as Tailwind utilities (`text-gold`, `bg-carbon`, `bg-ivory`, etc.).
- **Dark mode** via `.dark` class managed by `ThemeProvider` (client component). System `prefers-color-scheme` fallback with `:root:not(.light)` selector for SSR.
- **Shape language:** `rounded-sm` everywhere (buttons, cards, inputs, toggle). Don't introduce `rounded-lg` or `rounded-2xl`.
- **Button pattern:** Primary = gold fill + border, inverts to transparent + gold text on hover. Secondary = border + sweep-fill on hover. Both use uppercase `tracking-[0.12em]`. Don't use `buttonVariants()` — custom classes directly.
- **Forms:** always `noValidate` — the browser's native validation bubbles are never acceptable. Validation happens in zod server-side and renders as styled inline errors.
- **Micro-animations (house rule, per Gray):** any show/hide UI — dropdowns, disclosures, inline forms, floating bars — animates open/closed. Pattern: framer-motion `AnimatePresence` + height 0↔auto with opacity, ~0.22s, ease `[0.22, 1, 0.36, 1]`; shared helper `components/motion/expand.tsx` (`<Expand show={...}>`); fixed-position elements slide + fade instead. Never pop UI in/out instantly. The hero's signature bowed underline also draws under the nav "Configurator" link once the user scrolls past the first viewport (`usePastFold` in `components/nav.tsx`) — by design it is never on screen at the same time as the hero's. **House overlays:** `components/configurator/modal.tsx` (near-fullscreen dialog — mobile filters, builder history; backdrop/X/Escape close), the lightbox inside `product-thumb.tsx` (every real product image click-zooms; failed/missing images stay inert), and `chart-hover.tsx` (client crosshair + snap tooltip layered over the SERVER-rendered price-chart SVG — keep the chart itself zero-JS; the deliberate decision vs adopting Recharts is on record: revisit only when a chart needs a second series).

## shadcn base-nova

Uses **base-ui** primitives, not Radix. Key API differences:
- `Button` does **not** support `asChild`. Use `buttonVariants()` with a plain `<Link>` or custom classes directly.
- `Accordion` does **not** take `type="single" collapsible`. Single mode is the default.
- Contact form uses **native** `<select>` and `<input type="radio">` for clean FormData posting — not the shadcn Select component.

## Contact Form

Server action in `app/contact/actions.ts`. Zod-validated. Two email paths:
- **With `RESEND_API_KEY`:** sends notification to both founders + confirmation to lead via `noreply@notify.trophysim.com`.
- **Without key:** logs to console, returns success (dev/staging mode).

Form preserves user input on validation error via `values` field in the action return + `key` prop on the form element to force remount with `defaultValue`.

Budget ranges live in `lib/schemas.ts` ($0–5k / $5–10k / $10–25k / $25k+ / not sure). Choosing Team/enterprise expands Company (required) + company address (optional) via `<Expand>`; both render as rows in the internal email only. When no `?build=` is attached, the form shows a builder callout (spec it in `/builder`, the parts list attaches automatically) in place of the attached-build chip.

## Email Branding

**Every outbound email goes through `renderEmail()` in `lib/email.ts`** — one branded, table-based, inline-styled template (carbon header + logo, gold rule, white card, ivory backdrop, footer with legal name + tagline) producing both HTML and plain-text. Current senders: auth OTPs (`lib/auth-email.ts`), contact notifications + lead confirmation (`app/contact/actions.ts`), price-drop alerts (`lib/configurator/price-history.ts`), content reports (`lib/configurator/actions.ts`). New emails must use it — never send raw text-only emails.

## Glow Pattern

Radial gradient glow divs for atmospheric warmth. In **light mode** they're hidden (sections use `bg-ivory` instead). In **dark mode** they use `rgba(250,247,239,...)` (brand-ivory) at 9–20% opacity. Don't reintroduce gold (`rgba(186,117,23,...)`) glows per Mark's design feedback.

## Environment

```
RESEND_API_KEY                  — Resend API key. Unset = form degrades gracefully.
NEXT_PUBLIC_SITE_URL            — Absolute URL. Defaults to https://www.trophysim.com
NEXT_PUBLIC_TURNSTILE_SITE_KEY  — Cloudflare Turnstile site key (public). Unset = widget hidden.
TURNSTILE_SECRET_KEY            — Cloudflare Turnstile secret. Unset = verification skipped.
NEXT_PUBLIC_POSTHOG_KEY         — PostHog project key. Unset = analytics fully disabled.
NEXT_PUBLIC_POSTHOG_HOST        — PostHog host. Defaults to https://us.i.posthog.com
DATABASE_URL                    — Neon Postgres (pooled). From the Vercel Neon integration.
DATABASE_URL_UNPOOLED           — Neon direct connection. Used by drizzle-kit only.
BETTER_AUTH_SECRET              — Session signing secret for configurator admin auth.
BETTER_AUTH_URL                 — Auth base URL (http://localhost:3000 locally, site URL in prod).
GOOGLE_CLIENT_ID / _SECRET      — Google OAuth (optional). Unset = Google button hidden.
```

Production env vars live in Vercel project settings, not in the repo.

## Event / Campaign Routes

- **`/showcase`** — Editorial single-viewport page designed to be displayed on a screen at events (e.g. GT World Challenge COTA). Light-mode-first with big "Championship standard, delivered." headline, three numbered differentiator cards, and a server-rendered QR card on the right. Sized to fit a 1080p+ desktop viewport on `lg+`, scrolls naturally on mobile. `noindex`.

The nav is hidden on `/showcase` via `components/layout-chrome.tsx` (prefix list). The footer remains in flow below the fold. (The brands marquee was pulled from the layout Aug 2026 per Gray — component kept at `components/sections/brands-marquee.tsx` for a possible return.)

QR encodes `https://www.trophysim.com/?utm_source=cota&utm_medium=qr&utm_campaign=gtwc-2026`. PostHog auto-captures the UTMs as the visitor lands on home.

The contact form reads `?source=` from the URL (any campaign — not just COTA) and surfaces it in the internal email subject (`[cota] New ...`) and body (`Source: cota`). The lead's confirmation email omits the source.

## Analytics

PostHog wired in `components/analytics/posthog-provider.tsx` with cookieless persistence (`memory`), no consent banner. Pageviews captured manually on App Router route changes. Ingestion proxied through `/ingest/*` rewrites in `next.config.ts` to dodge ad blockers. UTM params are auto-captured by the SDK on every pageview.

## Error tracking

**PostHog, not Sentry** (Gray's call — one vendor, and exceptions land beside the funnel events and person profile that produced them).

- **Client:** `capture_exceptions: true` in the provider autocaptures unhandled errors and promise rejections; browser-extension noise is excluded.
- **Boundaries:** `app/error.tsx` (route-level — nav/footer survive, offers `reset()`, shows the error digest as a user-quotable reference) and `app/global-error.tsx` (root-layout failures; replaces the whole document, so it's deliberately dependency-free and inline-styled). Both report to PostHog.
- **Server:** `reportError(error, { scope, action, extra, userId })` from `lib/error-tracking.ts` — `server-only`, uses `posthog-node`'s `captureExceptionImmediate` (serverless-safe: nothing sits in a batch when the function freezes), **always** console.errors too so Vercel logs stay useful, and never throws from the reporting path. Degrades to console-only when `NEXT_PUBLIC_POSTHOG_KEY` is unset.
- Wired at the highest-value sites: the nightly cron (per-stage, so a silent failure is visible and partial progress is returned), contact-form send failures (a dropped lead is the costliest failure here), and per-alert email failures. The remaining `console.error` call sites in admin actions are candidates as they prove noisy.

## Parts Configurator

PC-Part-Picker for sim racing gear. Working spec: `CONFIGURATOR.md`.

**URL map:** `/builder` (the build tool) · `/list/[code]` (**deterministic parts-list permalink** — the URL is a pure function of the parts: a hash-looking base62 token encoding a varint stream over `products.numId` (`lib/configurator/list-code.ts`); same parts = same URL, PCPP-style; noindex; unowned/immutable — vs `/builds/[slug]` which are owned/social. The builder's permalink bar shows the live list URL as you edit, "Get this built" attaches `?list=`, build pages link their derived list code, and both list + build pages render a combined per-day price chart via `getCombinedPriceHistory`) · `/watchlist` (signed-in price-watch management: per-alert 90-day chart with a dashed target line, remove buttons; alerts are EMAIL-keyed, not userId-keyed; noindex) · `/terms` (ToS, indexable, drafted in-house pending attorney review) · `/parts` (all-parts index — search/category/in-stock filters + sortable columns over the whole active catalog, indexable) · `/parts/[category]` (category page = the filterable choose table, indexable) · `/parts/[category]/[slug]` (product detail) · `/guides` + `/guides/[slug]` (admin-curated tier builds, indexable) · `/builds` (public Completed Builds gallery) · `/builds/[slug]` (build permalinks — noindex until the owner publishes, then indexable) · `/admin` (gated). Public routes live in the `app/(configurator)/` route group, which renders the Builder / Products / Guides / Completed Builds / Watchlist sub-nav (icon-only below `md`); the Products mega-menu opens with an "All parts" row (→ `/parts`) above the category tiles. Build state is shared across routes via localStorage (`components/configurator/use-build.ts`).

**Build photos:** Vercel Blob (store `trophysim-photos`, public, linked to the project; `BLOB_READ_WRITE_TOKEN` auto-provisioned). Client uploads via `/api/blob/upload` (`handleUpload` token route: owner-only, `builds/<buildId>/` prefix enforced, image types, 8 MB, max 6/build) then registered through the `addBuildPhoto` action, which re-validates the URL points into our store at that build's prefix. `removeBuildPhoto` (owner/admin) deletes the blob too. First photo = gallery card cover. Photos render via `next/image` against an explicit hostname allowlist (`imageHosts` in `next.config.ts` — a new vendor's image host must be added there or its images won't load). The same token route also allows **admin product-image uploads** under a `products/` prefix (admin-gated, image types, 8 MB) — the product form's Image URL row takes a typed URL or an upload and shows a live thumbnail.

**Profiles & drafts:** `user.username` is a claimable handle (lowercase kebab, reserved-word list, managed by `lib/account-actions.ts` — NOT a better-auth field). Public profile at `/u/[username]` (noindex): published builds + recent reviews. Author names link to profiles wherever a handle exists (build pages, comments, reviews). The account page manages drafts: per-build "Open in builder" + two-step delete (`deleteBuild` — blocked when a guide references the build).

**Votes, reports, compare:** `build_votes` (one per user per published build, no self-votes; gallery has Newest/Top sort) — vote state is fetched client-side via `getBuildVoteState` so build pages stay static. `reports` table + `reportContent` action: any signed-in user can flag a build/comment/review (one report per user per target); founders get a Resend email with the link. `/compare?p=slug1,slug2` (noindex, 2–4 same-category parts, spec rows that differ marked gold) — entry via checkboxes + floating bar in the choose tables, which also gained an in-stock filter.

**Build comments:** `comments` table — on **published** builds only, with **single-level replies** (`parentId` self-reference; replies must point at a top-level comment, enforced in `addComment`; deleting a parent cascades to replies). Delete = author, build owner, or admin. Rendered by `components/configurator/comments.tsx` with a gold "Builder" badge on the owner's comments; gallery cards show counts.

**Part reviews:** `reviews` table, one per user per product (unique index — resubmitting updates). `upsertReview`/`deleteReview` in `lib/configurator/actions.ts` (session-checked; delete = author or admin). Product pages render stars + review list + form (`components/configurator/reviews.tsx`), emit `AggregateRating` JSON-LD, and choose tables get a Rating column + sort. Category/product pages revalidate on review writes.

**Guides & completed builds:** a guide row (`guides` table, admin CRUD at `/admin/guides`) references a saved build by slug and carries title/tier/blurb/sortOrder/published — build the parts list in the builder first, then wrap a guide around it. The `tier` label matches `lib/tiers.ts` names and cross-links `/services`. User builds publish to the gallery via owner-only `publishBuild` (title + description, sets `builds.publishedAt`); owners AND admins can unpublish (moderation). Attribution: guide CTAs use `?source=guide-<slug>`. `npm run db:seed-examples` (`scripts/seed-examples.ts`) idempotently seeds the three tier guides + three example gallery builds (fixed slugs like `guidepremium` / `gt7livingroom`, `source = "seed-examples"`, `userId` null; parts lists verified through `evaluateBuild` before insert).

- **Data:** Neon Postgres (Vercel integration `neon-aqua-jacket`) + Drizzle. Schema in `lib/db/schema.ts`; client in `lib/db/index.ts` (node-postgres pool + `attachDatabasePool`). `npm run db:push` applies schema (uses `DATABASE_URL_UNPOOLED`), `npm run db:seed` upserts the catalog idempotently. **NEVER run `db:push --force` — the DB is shared prod and `--force` auto-accepts drizzle's data-loss statements (it recreated the products table on Aug 5 2026 and cascaded away offers/reviews/price history; recovered via script replay). Schema changes ship as targeted SQL (`ALTER TABLE … ADD COLUMN`) or an interactive `db:push` where you READ the plan before approving.**
- **Categories carry their spec-field definitions** (`specFields` jsonb) — the admin form and product filters are generated from them. Canonical defs live in `lib/configurator/specs.ts`; spec KEYS are load-bearing (the rules engine reads them) — renaming one is a breaking change.
- **DB frugality (Neon bills compute wake-time):** `/builder` is request-dynamic (reads searchParams), so its full-catalog fetch goes through `lib/configurator/catalog-cache.ts` — `unstable_cache`, 5-min revalidate, tag `CATALOG_TAG`. Admin catalog writes call `updateTag(CATALOG_TAG)` (Next 16.3: `updateTag` in Server Actions, `revalidateTag(tag, profile)` elsewhere — the cron uses the latter); a cache hit opens no DB connection, which is what lets Neon scale to zero. NB: `unstable_cache` JSON-serializes, so Date columns revive as strings — nothing downstream of /builder reads them; keep it that way. Product pages fetch related items via `getRelatedProducts` (LIMIT 4, same-brand-first) — never re-fetch a whole category to render a card strip; that pattern was O(category²) across ISR re-renders.
- **Client payload discipline:** catalog rows cross the client boundary as `CatalogProduct` (`toCatalogProduct` in queries.ts — no description/timestamps, brand/category slimmed to `{id,name}`; the full joined category repeated its `specFields` jsonb once per row and pages ran 1 MB+). The choose tables' whole-catalog compat prop ships as `RulesProduct` (`toRulesProduct` — the 5 fields the rules engine reads; `evaluateBuild` is typed against it, so a rule referencing a new product field is a compile error until it's added to the slim shape). Never pass raw `ProductWithOffers[]`/`ProductWithRefs[]` to a `"use client"` component. Slimming cut /builder 983→420 KB and /parts/wheel 1,222→368 KB uncompressed (Aug 2026).
- **Compatibility engine:** `lib/configurator/rules.ts`, pure TS, runs client-side in the builder and server-side on build pages. Verdict levels: incompatible / warning / note. Console support = base + wheel licensing intersection. **Adapter-aware** (Aug 2026): `adapter`-category products (quick-release/wheel-hub/usb-conversion with from/toEcosystem specs) resolve cross-ecosystem conflicts — adapter in the build → note; available in catalog (pass it as `evaluateBuild(items, catalog)`) → warning with a suggestion; none → incompatible. **Bundle/integrated awareness** (Aug 2026): wheelbase specs `includedWheel`/`includedPedals`/`integratedWheel` (all 56 backfilled from manufacturers) — integrated base + separate wheel = incompatible; bundle + separate part = note; the builder shows a boxed "Included with X" hint on covered empty slots and counts them toward completeness (`inclusions` in `components/configurator/builder.tsx`). `scripts/sync-category-specs.ts` pushes new spec keys to the DB without re-seeding products. 17 categories total (added pedal-addon, monitor-mount, vr, button-box, haptics, motion, adapter to match Ready Set Sim's taxonomy — see NOTES.md competitor watch).
- **Auth:** better-auth (`lib/auth.ts`) with **public email/password signup** (site-wide accounts). Email verification is **6-digit OTP codes via the emailOTP plugin — never magic links** (Gray's explicit preference); OTP delivery in `lib/auth-email.ts` (logs to console without `RESEND_API_KEY`). Pages: `/login` (honors `?next=`), `/signup`, `/forgot-password`, `/account`. Admin role only via `npm run admin:create -- <email> <password>`; admin UI at `/admin` gates on `role === "admin"` and server actions must re-check it themselves. Signed-in saves attach `builds.userId`; `/account` lists your builds.
- **Builds** are anonymous with short-slug permalinks (`/builds/[slug]`, noindex). "Get this built" routes to `/contact?source=configurator&build=<slug>`; the contact action appends the build URL to the internal email.
- **Admin UI:** slim sticky bar (`components/admin/admin-bar.tsx`) — Catalog tab, a New Product mega-menu dropdown (per-category links, same animation as the public subnav), Brands, Guides, Gallery (`/admin/builds`, published-build moderation), Reports (`/admin/reports`, flagged-content queue: dismiss / remove content). **Moderation lives ONLY in the admin portal** — public pages render no admin controls (owner/author controls stay); server actions keep their admin capability. The `/admin` catalog (`components/admin/catalog-table.tsx`) is URL-param driven: search (name/slug/brand), sortable columns, thumbnails, pagination (25/50/100 per page), and checkbox multi-select with a floating bulk bar (set status / two-step delete; offers/reviews/price history cascade via FKs, build jsonb references go stale — same trade-off as single delete). The product form is table-style rows (`RowField` in `components/admin/ui.tsx`); the slug auto-generates from the name with a debounced availability check (`app/admin/slug-actions.ts`) that auto-suffixes `-2`/`-3` when taken.
- **Analytics funnel** (PostHog via `lib/analytics.ts` `track()`): `part_added`, `part_removed`, `incompatibility_hit`, `build_completed`, `build_saved`, `quote_requested`, `affiliate_clicked`.
- **Affiliate:** offer URLs are affiliate-tagged in the DB when programs exist; outbound links use `rel="sponsored nofollow"` + an FTC disclosure line near offers.
- **Price history:** `price_points` snapshots — written on admin offer edits, nightly by the `/api/cron/price-sync` cron (vercel.json; needs `CRON_SECRET` in env), or manually via `npm run price:snapshot`. One point per (product, vendor) per UTC day; MSRP is tracked as vendor `"MSRP"`. Product pages render a best-price-per-day SVG chart + "lowest in 90 days" badge. Price-drop alerts (`price_alerts`) are **account-only** — `createPriceAlertAction` requires a session and always uses the session's verified email (an anonymous form taking a typed address would be a mass-mail amplifier through our sending domain), capped at 100 active watches per user, and the cron fires only when the price is **strictly below** the target. Checked nightly and emailed via Resend with tokenized unsubscribe (`/api/alerts/unsubscribe`, GET + POST for RFC 8058 one-click; alert emails send `List-Unsubscribe` headers per Gmail/Yahoo bulk rules). Signed-in users manage watches at `/watchlist` (email-keyed match). **CAN-SPAM gap: the email footer needs a real postal address — founder decision pending (TODO.md).** Vendor feed adapters (affiliate feeds/APIs only — never scraping) register in `lib/configurator/price-feeds.ts`.

## Admin Dashboard & Ops Tables

`/admin` **is** the dashboard — the founder-facing landing surface. The catalog table moved to `/admin/catalog`; a dashboard nobody lands on is a dashboard nobody reads. Action-queue rows deep-link into pre-applied catalog filters (`?status=draft`, `?missingImage=1`), which render as real visible controls so an arriving filter can be seen and cleared. Three ops tables back it, added Aug 2026 via targeted SQL (`scripts/migrations/2026-08-10-ops-tables.sql` — additive `CREATE TABLE IF NOT EXISTS` only; **never** `db:push --force`):

- **`leads`** — contact-form submissions. The form now **persists first, emails second**: email is a lossy store (a Resend outage or a deleted thread lost the lead outright, and conversion was unmeasurable). A DB failure is reported and swallowed so the email remains the fallback path; `emailSent`/`emailError` record which half succeeded (`emailSent=false` + `emailError=null` means Resend was unprovisioned and no send was attempted).
- **`cron_runs`** — one row per cron invocation. A nightly job that silently stops raises no error, so nothing alerts; the dashboard flags a `price-sync` run older than 36h. Bookkeeping never fails the job.
- **`affiliate_programs`** — the affiliate pipeline (see below).

`lib/ops/action-queue.ts` builds the **"Needs a human"** queue — draft products, missing images, flagged reports, new leads, armed price watches, products with no vendor offer. Every item is a single aggregate query (never fetch rows to count them) and deep-links to the filtered admin view. Zero-count items are filtered out.

**Spec coverage is derived, not hand-listed.** `getSpecCoverage()` intersects each category's own `specFields` with `RULES_ENGINE_SPEC_KEYS` (regenerate that set by grepping `spec<…>(x, "key")` out of `rules.ts`). An earlier hand-maintained per-category map silently reported every cockpit as broken because it checked `mountPattern` when cockpits define `wheelbaseMount`. The panel matters because a product missing a load-bearing spec doesn't look broken — the compatibility engine just can't reason about it.

**Never write a placeholder into `specs` to silence the panel.** An absent spec is *meaningful* to the engine: a cockpit with no `torqueRatingNm` falls back to warning from `construction` ("20 Nm on a wheel stand will flex noticeably"), so a sentinel value would silence a real customer-facing warning. When a manufacturer genuinely doesn't publish a value, record the key in `products.specsUnavailable` (`scripts/apply-specs-unavailable.ts`) — the engine keeps seeing the spec as absent, and the coverage panel counts it as resolved-but-unpublished rather than outstanding work.

**Usage & billing shows vendor-reported actuals, never estimates** (`lib/ops/usage.ts`). Vercel's `GET /v1/billing/charges` returns real per-service USD (`effectiveCost` = what the usage is worth, `billedCost` = what's actually charged after plan allowances — the gap is the outgrowing-the-plan signal). Neon's project API returns measured consumption counters; dollars are computed from published Launch rates and **must stay labeled "computed at list rates"**. Missing credentials render "not configured", never a guessed number. Needs `OPS_VERCEL_TOKEN`, `OPS_VERCEL_TEAM_ID`, `NEON_API_KEY`, `NEON_PROJECT_ID`.

**Price feeds vs affiliate programs are two different things — don't conflate them** (Gray's call, Aug 2026). A brand's own documented first-party commerce endpoint (Shopify `/products.json`, WooCommerce Store API `/wp-json/wc/store/…`) is **fair game for price fetching** — it's published platform API surface, not scraping, and it's what replaces MSRP with live pricing. But a feed pays **zero commission**. `hasProductFeed: true` means "we can read prices," never "this brand is handled": as of the Aug 2026 sweep, **$75k of catalog MSRP has a readable feed and no commission path at all** (Simucube, Sigma Integrale, Gomez, Advanced SimRacing…). Always pursue the affiliate program *as well*, and keep the two workstreams separate — a `no_program`/`researching` row with a feed is a price win and an open revenue task simultaneously. Only two genuinely affiliate-sanctioned feeds exist so far (Logitech G via Impact, Sony via Partnerize), both post-approval.

**Affiliate tracker** (`/admin/affiliates`): one row per *program*, not per brand — networks and marketplaces cover many merchants at once. The catalog join is the point: rows carry **revenue exposure** (active products across the linked brands × typical price) so the queue self-prioritizes. `blockedOn` splits work into `agent` (research: does a program exist, signup URL, commission, cookie window, feed availability — parallelizable across the brand list) and `human` (applying, negotiating, signing — anything needing LLC identity). `hasProductFeed`/`feedUrl` are what turn an approved program into a `lib/configurator/price-feeds.ts` adapter.

## Task Tracking

Notion is no longer used (workspace retired August 2026 — don't reach for the Notion MCP connector; it points at an unrelated workspace). `TODO.md` in the repo root is the source of truth for what's done and what's pending. Check it before suggesting work and keep it current as items land.

## Key Documentation

- `README.md` — stack, pages, scripts, env table, workflow (the front door).
- `CONFIGURATOR.md` — configurator spec as built (routes, rules engine, data model).
- `TODO.md` — launch checklist, founder queues, and the SEO roadmap (the task board).
- `NOTES.md` — open assumptions, follow-ups, competitor watch.
- `IMPROVEMENTS.md` — design elevation ideas for future work.
- `scripts/import/rss-gap/REVIEW.md` — draft products awaiting founder review.
- `scripts/import/rss-gap/IMAGE-ISSUES.md` — image health sweep results.
- `public/brands/README.md` — how to add hardware brand logos to the marquee.

Keep these current as work lands — `README.md` and `CONFIGURATOR.md` went stale
through the Aug 2026 build and had to be rewritten wholesale at launch.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
