# TrophySim site — open assumptions & follow-ups

A working scratchpad. Each item is something I (Claude) made an assumption about
or left for Mark/Gray to revisit. Trim entries as they're resolved.

## Mark's confirmed product specs (April 2026)

- **Tier names are now confirmed:** Trophy Premium / Trophy Max / Trophy Ultra.
- The "Most popular" badge is on Trophy Max (was on Podium, same slot).
- Mark's docs position primarily B2B but we're keeping dual audience on the
  site for now — confirm with Mark later.
- Mark mentioned an Instagram page is live and a logo redesign is in progress.
- Price ranges from Mark's spec sheet are **NOT** shown on the site (per the
  Website Vision exclusion of pricing) — internal only.

## SEO follow-ups (need from Mark/Gray)

- **Real street address.** LocalBusiness schema currently uses Austin city only
  (no street). Once we have a real address (a virtual mailbox like Earth Class
  Mail / Anytime Mailbox at ~$20/mo, or a real office) update
  `lib/seo.ts` → `organizationJsonLd()` → `address.streetAddress`. This
  unlocks Google Business Profile and substantially boosts local SEO.
- **Business phone.** No phone yet. Add `telephone` field to the same schema
  once provisioned. Could be a Google Voice number to start.
- **Founder headshots.** Person schema `image` field currently uses the
  TrophySim favicon as a placeholder. When real headshots exist, drop them at
  `public/founders/mark.jpg` and `public/founders/gray.jpg` and update the
  `image` field in `lib/seo.ts` → `personJsonLd()`. Real face photos are a
  significant E-E-A-T trust signal.
- **OG images need a visual upgrade.** Current per-page OG cards in
  `lib/og.tsx` use the simple gradient + type template (no photo). When real
  install photography or rig screenshots exist, revisit `lib/og.tsx` to
  layer them in so the social previews match the rest of the site
  aesthetic.
- **Person `knowsAbout`.** Could enrich each founder schema with topical
  expertise tags (sim racing, force-feedback calibration, telemetry, etc.)
  in `lib/founders.ts`. Helps niche topical relevance.
- **Person `hasOccupation`.** More granular than `jobTitle`. Worth adding
  alongside any future expansion of the About page.

## Dylan Foley — remaining follow-ups

- **Title**: currently set to "Co-founder & CDO" — Mark to confirm.
- **Photo**: Person schema `image` field defaults to the favicon until
  headshots exist (applies to all founders).

## URGENT — TrophySim company LinkedIn page

The footer LinkedIn icon currently links to **Mark's personal profile** as a
placeholder. We need to create the TrophySim company LinkedIn page ASAP and
swap the URL in `lib/site.ts` (`social` array). Look for the TODO comment
next to the LinkedIn entry.

## Brand assets

- **Logo SVG is missing.** I'm rendering the logo as a pure-type wordmark
  (`components/brand/logo.tsx`) until a vector lands. When the SVG is ready,
  drop it at `public/logo.svg` and swap the wordmark internals to render it.
  Same for the nav and footer.
- **Favicon** is generated dynamically by `app/icon.tsx` — a simple gold "T"
  on carbon. Replace with a real mark from the SVG when available (drop a
  static `app/icon.png` or update `icon.tsx` to render the mark).
- **OG image** is generated dynamically by `app/opengraph-image.tsx` from
  type only — no logo art yet. Refresh once the SVG lands.

## Copy

- **Headline / value prop wording** on the home hero is my draft in TrophySim
  voice. Bless it or rewrite it.
- **Differentiators** — I lean lightly on "LSR pedigree." Mark, confirm how
  publicly we want to invoke LSR (Longhorn Sim Racing?) on a marketing page.
- **Package tier names** — I propose `Contender · Podium · Championship`. Open
  to alternatives (`Apex · Apex Pro · Apex Elite`, etc).
- **FAQ answers** — service area, brand-agnostic claim, install duration are
  all drafted conservatively. Fact-check before launch.
- **Two-audience copy** — I refer to enterprise clients as "teams, training
  facilities, and enterprise clients." Edit if there's a preferred phrasing.

## Infrastructure

- **Resend** is not yet provisioned. The contact server action is wired but
  short-circuits to a "logged locally" success path when `RESEND_API_KEY` is
  unset. Drop the key in `.env.local` to turn on real delivery.
- **Zoho** is configured for `@trophysim.com` per Gray. Resend sends via the
  `notify.trophysim.com` subdomain with `noreply@notify.trophysim.com` as
  the from address.
- **Email routing** in `lib/site.ts`:
  - `email.contact` (`mark@trophysim.com`) is the public-facing address shown in
    the footer, contact sidebar, privacy policy, and mailto links.
  - `email.notifyTo` is the primary form recipient (Mark).
  - `email.notifyCc` includes Gray and Dylan Foley (`dylan@trophysim.com`,
    business side, joined April 2026).
- **Vercel** project + DNS cutover deferred until you're ready to ship.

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
- No dark-mode toggle yet — currently keyed off `prefers-color-scheme`. Add a
  toggle later if desired.
- `next/font` loads Barlow and Barlow Condensed at the layout level and
  exposes them as `--font-sans` and `--font-display`. Heading elements pick
  up the display font globally via `app/globals.css`.

## Verification snapshot (last green build)

- `npx next build` → clean, all routes static.
- `npx eslint .` → 0 errors, 0 warnings.
- All seven routes return 200 from `next dev`:
  `/`, `/services`, `/contact`, `/sitemap.xml`, `/robots.txt`, `/icon`,
  `/opengraph-image`.
- Homepage HTML contains `application/ld+json`, `og:title`, `og:image`,
  `og:description`, `twitter:card`.
