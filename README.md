# TrophySim — Public Site

> **Archived.** TrophySim closed in November 2026. This repo is frozen. The
> live demo at [trophysim.graymarshall.dev](https://trophysim.graymarshall.dev)
> is a static snapshot: the catalog, guides, builds and price history are
> frozen as of Nov 30, 2026 in `data/archive/`, and are served with no
> database, auth, email or analytics. The sections below describe the site as
> it ran in production (Neon, better-auth, Resend, PostHog). Most of that
> plumbing is still in the code but no longer wired up.

Marketing site **and parts configurator** for **Trophy Sim Solutions LLC**
(operating as TrophySim), originally deployed at www.trophysim.com.

## Stack

- Next.js 16 (App Router, Turbopack) · React 19 · TypeScript
- Tailwind CSS v4 · shadcn/ui (base-nova) · Lucide · Framer Motion
- Neon Postgres + Drizzle ORM (catalog, builds, accounts, price history)
- better-auth (email/password + Google, 6-digit OTP email verification)
- Vercel Blob (build photos, product images) · Resend (transactional email)
- PostHog (product analytics **and error tracking**) · Cloudflare Turnstile
- Zoho Mail (founder mailboxes) · Vercel (hosting)

## Pages

**Marketing**

- `/` — Home · `/services` · `/about` · `/contact` (quote form)
- `/privacy` · `/terms`
- `/showcase` — single-viewport event poster (QR + campaign UTMs), `noindex`

**Parts configurator** — see [`CONFIGURATOR.md`](./CONFIGURATOR.md)

- `/builder` — the build tool: compatibility checks, running total, exports
- `/parts` · `/parts/[category]` · `/parts/[category]/[slug]` — catalog
- `/list/[code]` — deterministic parts-list permalinks (`noindex`)
- `/compare` — 2–4 same-category parts side by side (`noindex`)
- `/guides` · `/builds` — curated tier builds, community gallery
- `/watchlist` — price-watch management (`noindex`)

**Accounts & admin**

- `/login` · `/signup` · `/forgot-password` · `/account` · `/u/[username]`
- `/admin` — gated portal: catalog, brands, guides, gallery + report
  moderation

## Local development

```bash
npm install
cp .env.example .env.local   # then fill in — see Environment below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> The `DATABASE_URL` from the Vercel integration is **shared across all
> environments** — local development reads and writes production data. Treat
> every script run accordingly.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | dev server · production build · serve build |
| `npm run lint` | ESLint |
| `npm run db:push` | apply `lib/db/schema.ts` (uses the unpooled URL) |
| `npm run db:seed` | upsert the base catalog (idempotent) |
| `npm run db:seed-examples` | seed tier guides + example gallery builds |
| `npm run db:seed-reviews` | seed staff reviews (test data) |
| `npm run db:import-rss-gap` | import researched catalog gap data |
| `npm run admin:create -- <email> <pw>` | create an admin account |
| `npm run price:snapshot` | record a price-history point per product |
| `npm run images:mirror-tail` | mirror long-tail vendor images to Blob |
| `node scripts/og/generate-cards.mjs` | rebuild the per-route OG cards (capture recipe in the file header) |

**Never run `db:push --force`** — Drizzle will silently accept data-loss
statements against the shared production database. Use targeted SQL or an
interactive push where you read the plan first.

## Environment

Copy `.env.example` to `.env.local`. Unset optional keys degrade gracefully
(the contact form logs instead of emailing, the Google button hides, analytics
disables). Production values live in the Vercel project settings.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED` | Neon Postgres (pooled / direct for migrations) |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` | session signing · auth base URL |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional Google sign-in |
| `RESEND_API_KEY` | transactional email |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob (auto-provisioned on Vercel) |
| `CRON_SECRET` | guards `/api/cron/price-sync` |
| `NEXT_PUBLIC_SITE_URL` | absolute links in OG tags, JSON-LD, sitemap |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | bot protection |
| `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | analytics |

## Branch workflow

- **`main`** — production. Every push triggers a Vercel build and deploy.
- **`dev`** — working branch. Push freely; Vercel skips builds via the
  `ignoreCommand` in `vercel.json`.

Ship by fast-forwarding `main` from `dev`, or open a PR for larger payloads:

```bash
git checkout main && git merge dev --ff-only && git push && git checkout dev
```

## Architecture notes

Content lives in plain TypeScript modules under `lib/`, consumed by **both**
visible components and SEO schemas, so the two can't drift (Google penalizes
mismatches between structured data and rendered content):

- `lib/site.ts` — site config (name, tagline, domains, nav, footer, social)
- `lib/tiers.ts` · `lib/faq.ts` · `lib/founders.ts` — marketing content
- `lib/seo.ts` — schema generators + `canonical()`
- `lib/schemas.ts` — Zod contact-form schema
- `lib/configurator/specs.ts` — canonical category + spec-field definitions
  (spec **keys are load-bearing** — the rules engine reads them)
- `lib/configurator/rules.ts` — the compatibility engine (pure TypeScript)
- `lib/configurator/category-copy.ts` — category buying-guide prose
- `lib/db/schema.ts` — Drizzle schema

**Adding a page? Spread `ogImage` into its `openGraph` block.** Next *replaces*
the parent `openGraph` object rather than merging it, so a page that sets its
own `openGraph: { title, description, url }` inherits no image — and the root
`app/opengraph-image.jpg` file convention doesn't reach into that segment
either. The page then unfurls with no preview at all. Routes with their own
`opengraph-image.jpg` card (`/`, `/services`, `/about`, `/contact`) must *not*
spread it; the file wins there.

## Documentation

- [`CLAUDE.md`](./CLAUDE.md) — architecture and house rules (the deep reference)
- [`CONFIGURATOR.md`](./CONFIGURATOR.md) — configurator spec, as built
- [`TODO.md`](./TODO.md) — task board and SEO roadmap
- [`NOTES.md`](./NOTES.md) — open assumptions, competitor watch
- [`IMPROVEMENTS.md`](./IMPROVEMENTS.md) — design elevation ideas
