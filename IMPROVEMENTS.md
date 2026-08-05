# Design elevation — future ideas

The MVP is competent-marketing-template territory. These are the levers to pull
when we want the site to feel like *TrophySim* and not "another startup brochure."
Roughly ranked by payoff-to-effort.

> **Status (Aug 2026):** shipped since this was written — grain overlay (#4),
> brands marquee (#5), page-header background photos, and a full-bleed photo
> hero with rig cutout (#1/#7, the Aug 2026 hero redesign). Still open:
> typography extremes (#2), motorsport component vocabulary (#3), mechanical
> motion identity (#5), layout asymmetry (#6).

## 1. Bring real hardware into the page

Largely addressed: the hero now runs a full-bleed cockpit photo + rig cutout,
and page headers carry photography. Remaining upside: sharp close-up hardware
shots (wheelbase, pedals from the side) in body sections, or the mid/bold
options below.

- **Cheap:** drop in 4–6 hardware photos (close-ups, hard crops, duotone gold/carbon).
- **Mid:** a hero loop video — slow pan across an installed cockpit.
- **Bold:** a Spline / `model-viewer` 3D rig that orbits on hover, or a parallax
  cockpit POV hero.

## 2. Push the typography to a confident extreme

Barlow Condensed is *built* for huge display type and we're using it timidly.

- Hero headline at 9–11xl with asymmetric line breaks and a measured italic accent.
- Oversized section numbers — race-livery style: "01" at 200pt as background art.
- A drop-cap or pull-quote treatment in body sections.
- Mixed-weight wordmarks ("Trophy" thin, "**Sim**" heavy) for tonal contrast.

## 3. Borrow motorsport vocabulary for components

Right now every section is rounded cards on a neutral background. The brand has a
built-in vocabulary nobody is using:

- **Race-timing board** layout for package tiers (rows, monospace numerals,
  sector colors) instead of generic pricing cards.
- **Telemetry strip** dividers between sections (animated tick rule, rpm-style
  accent) instead of plain `border-b`.
- **Spec-sheet** layout for "what's included" — left-aligned, technical, minimal
  chrome — instead of icon cards.
- **Pit-board** style stat callouts in the hero (sector-time format, but the
  labels are "rigs delivered / installs completed / hours calibrated").
- A **starting-grid** hover state on the audience cards.

## 4. Texture and depth

Everything is flat surfaces. Add:

- A subtle film grain / noise overlay (1–2% opacity) over the whole page.
- Carbon-weave SVG pattern on dark bands (very low contrast).
- Gold accents that look *brushed* — gradient + grain — rather than flat hex.
- Soft inner-shadow / bevel on the featured tier card so it reads as a metal
  plate, not a `<div>`.

## 5. Motion as identity, not garnish

The current reveals are generic SaaS fades. Replace with motion that feels
mechanical:

- Hero numerals that odometer-roll on first paint.
- Section eyebrows that "switch on" with a sub-frame stagger, like a sequenced
  light bar.
- Easing curves derived from a torque curve, not the standard ease-out.
- Marquee scroll of hardware brand wordmarks (Fanatec, MOZA, Simagic,
  Heusinkveld…) — instant credibility, takes 20 minutes.
- A subtle scroll-progress gauge in the corner instead of a generic bar.

## 6. Layout asymmetry

Break the centered `max-w-6xl` rhythm at least twice:

- Full-bleed dark bands.
- An offset grid where the headline pushes into the gutter.
- A 2/5 + 3/5 split instead of the safe 1/2 + 1/2.

## 7. The hero specifically

It's currently the weakest screen because it's the one that has to *sell*.
Options ranked by effort:

- **Cheapest big win:** full-bleed darkened cockpit photo behind the type, with
  a faint gold gradient overlay. ~2 hours.
- **Mid:** small animated SVG of a steering wheel that rotates 5° as the cursor
  moves. Handcrafted, distinctive.
- **Bold:** a Spline-rendered rig with a slow auto-orbit. Half a day, but the
  kind of thing that makes leads forward the link.

---

## Recommended first chase

If picking a single direction first: **#3 + #2 together.** Rebuild the
package-tier section as a race-timing board and push the hero/section type into
editorial territory. That alone moves the site from "looks good" to "looks like
*them*" — without needing any photography we don't have yet.
