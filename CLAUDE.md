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
| `lib/site.ts` | Site identity, domains, nav, social links, email addresses | Nav, footer, layout metadata, all schema generators |
| `lib/tiers.ts` | Trophy Premium / Max / Ultra specs (`shortBullets` for home teaser, `detailedBullets` for services) | `package-teaser.tsx`, `package-tiers.tsx`, `serviceJsonLd()` |
| `lib/faq.ts` | FAQ entries as `{ question, answer }` (plain text, no HTML) | `faq.tsx` accordion, `faqJsonLd()` |
| `lib/founders.ts` | Mark + Gray identity (name, jobTitle, linkedin, alumniOf) | About page founder cards, `personJsonLd()` |
| `lib/seo.ts` | Schema generators + `canonical()` URL helper | Layout (Org + WebSite), services page (FAQ + Service ×3), about page (Person ×2) |
| `lib/og.tsx` | Shared OG image template (`ogTemplate()`) | Per-route `opengraph-image.tsx` files |
| `lib/schemas.ts` | Zod contact form schema + budget/audience enums | `actions.ts` (validation), `contact-form.tsx` (field rendering) |

**When updating content (tier names, FAQ answers, founder details), edit the `lib/` module — not the component.** The component and the schema both import from the same source.

## Schema Cross-Linking

All JSON-LD schemas reference a single Organization entity via `@id`:
```
{siteUrl}/#business  →  ProfessionalService (root layout)
```
Service schemas use `provider: { "@id": ".../#business" }`. Person schemas use `worksFor: { "@id": ".../#business" }`. This lets Google consolidate all E-E-A-T signals into one entity graph.

## CSS / Theming

- **Tailwind CSS v4** with CSS-first config via `@theme inline` in `app/globals.css`.
- **Brand tokens** as CSS custom properties: `--brand-gold`, `--brand-gold-soft`, `--brand-amber`, `--brand-carbon`, `--brand-titanium`, `--brand-ivory`. Exposed as Tailwind utilities (`text-gold`, `bg-carbon`, `bg-ivory`, etc.).
- **Dark mode** via `.dark` class managed by `ThemeProvider` (client component). System `prefers-color-scheme` fallback with `:root:not(.light)` selector for SSR.
- **Shape language:** `rounded-sm` everywhere (buttons, cards, inputs, toggle). Don't introduce `rounded-lg` or `rounded-2xl`.
- **Button pattern:** Primary = gold fill + border, inverts to transparent + gold text on hover. Secondary = border + sweep-fill on hover. Both use uppercase `tracking-[0.12em]`. Don't use `buttonVariants()` — custom classes directly.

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
```

Production env vars live in Vercel project settings, not in the repo.

## Event / Campaign Routes

- **`/showcase`** — Editorial single-viewport page designed to be displayed on a screen at events (e.g. GT World Challenge COTA). Light-mode-first with big "Championship standard, delivered." headline, three numbered differentiator cards, and a server-rendered QR card on the right. Sized to fit a 1080p+ desktop viewport on `lg+`, scrolls naturally on mobile. `noindex`.

The nav is hidden on `/showcase` via `components/layout-chrome.tsx` (prefix list). Footer and brands marquee remain in flow but render below the fold.

QR encodes `https://www.trophysim.com/?utm_source=cota&utm_medium=qr&utm_campaign=gtwc-2026`. PostHog auto-captures the UTMs as the visitor lands on home.

The contact form reads `?source=` from the URL (any campaign — not just COTA) and surfaces it in the internal email subject (`[cota] New ...`) and body (`Source: cota`). The lead's confirmation email omits the source.

## Analytics

PostHog wired in `components/analytics/posthog-provider.tsx` with cookieless persistence (`memory`), no consent banner. Pageviews captured manually on App Router route changes. Ingestion proxied through `/ingest/*` rewrites in `next.config.ts` to dodge ad blockers. UTM params are auto-captured by the SDK on every pageview.

## Notion Integration

The Notion MCP connector is enabled for searching, fetching, and updating the TrophySim workspace. The **Website Task Board** (database ID `daf5d91c24c742debe15ec3a15da17c8`, data source `collection://ed1bca90-61ec-455d-b327-72b76425bdcc`) is the source of truth for what's done and what's pending. Check it before suggesting work.

## Key Documentation

- `NOTES.md` — open assumptions, follow-ups, items needed from Mark/Gray.
- `IMPROVEMENTS.md` — design elevation ideas for future work.
- `public/brands/README.md` — how to add hardware brand logos to the marquee.
