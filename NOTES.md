# TrophySim site — open assumptions & follow-ups

A working scratchpad. Each item is something I (Claude) made an assumption about
or left for Mark/Gray to revisit. Trim entries as they're resolved.

## Brand assets

- **Logo SVG is missing.** I'm rendering the logo as a pure-type wordmark
  (`components/brand/logo.tsx`) until a vector lands. When the SVG is ready,
  drop it at `public/logo.svg` and swap the wordmark internals to render it.
- **Favicon** is currently the Next.js default. We'll replace it during the
  SEO/infra milestone (derive from logo mark per Notion spec).
- **OG image** placeholder will be generated in the SEO milestone — uses brand
  type until the real logo art is in.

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
- **Zoho** is configured for `@trophysim.com` per Gray. The "from" address in
  the Resend payload assumes `hello@trophysim.com`. Confirm the actual sending
  address before flipping the key on.
- **Founder emails** in `lib/site.ts` are placeholders
  (`mark@trophysim.com`, `gray@trophysim.com`). Update if different.
- **Vercel** project + DNS cutover deferred until you're ready to ship.

## Stack notes

- shadcn was initialized with the `base-nova` preset (the new shadcn default
  for v4 / Tailwind v4). All `components/ui/*` files are vanilla shadcn — feel
  free to override directly.
- No dark-mode toggle yet — currently keyed off `prefers-color-scheme`. Add a
  toggle later if desired.
