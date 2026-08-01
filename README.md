# TrophySim — Public Site

Marketing site for **Trophy Sim Solutions LLC** (operating as TrophySim).
Deployed at [www.trophysim.com](https://www.trophysim.com).

## Stack

- Next.js 16 (App Router) · React 19 · TypeScript
- Tailwind CSS v4 · shadcn/ui (base-nova) · Lucide · Framer Motion
- Resend (transactional email, sending via `notify.trophysim.com`)
- Zoho Mail (founder mailboxes)
- Vercel (hosting + analytics)

## Pages

- `/` — Home (hero, what we do, audiences, how it works, packages, differentiators, CTA)
- `/services` — Services breakdown, package tiers, custom builds, process, FAQ
- `/about` — Founders, the LSR bench, company philosophy
- `/contact` — Quote form (Resend-backed) + contact sidebar
- `/privacy` — Privacy policy
- `/showcase` — Single-viewport event poster (QR + campaign UTMs), `noindex`
- `/not-found` — Custom 404

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — eslint

## Environment

Copy `.env.example` to `.env.local` and fill in:

- `RESEND_API_KEY` — without it, the contact form short-circuits to a logged
  success state (no real email sent). With it, submissions notify both
  founders and send a confirmation to the lead.
- `NEXT_PUBLIC_SITE_URL` — used for absolute links in OG tags, JSON-LD,
  sitemap. Defaults to `https://www.trophysim.com`.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` — Cloudflare
  Turnstile. Without them the widget is hidden and verification is skipped.
- `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` — PostHog analytics.
  Without the key, analytics is fully disabled.

In production, all of these are set in the Vercel project's environment
variables.

## Branch workflow

- **`main`** — production. Every push to `main` triggers a Vercel build and
  deploy. Treat it as the live branch.
- **`dev`** — working branch. Push freely; Vercel skips builds via the
  `ignoreCommand` in `vercel.json`. When ready to ship, fast-forward `main`
  from `dev` and push.

```bash
# typical flow
git checkout dev
# … make changes, commit, push to dev (no Vercel build) …
git checkout main && git merge dev --ff-only && git push
git checkout dev
```

## Architecture notes

Content lives in plain TypeScript modules under `lib/` and is consumed by
both visible components and SEO schemas:

- `lib/site.ts` — site config (name, tagline, domains, social, nav)
- `lib/tiers.ts` — Trophy Premium / Max / Ultra spec data
- `lib/faq.ts` — FAQ entries
- `lib/founders.ts` — Mark, Gray, and Dylan identity data
- `lib/seo.ts` — schema generators (`ProfessionalService`, `Service`,
  `Person`, `FAQPage`) and the `canonical()` URL helper
- `lib/schemas.ts` — Zod contact form schema + budget/audience enums

This single-source-of-truth pattern keeps the schema and the visible page
content from drifting out of sync — Google penalizes mismatches between
FAQ schema and rendered FAQ content, etc.

## Notes

Open assumptions, follow-ups, and items needed from Mark/Gray live in
[`NOTES.md`](./NOTES.md).
