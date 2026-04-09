# Brand logos for the marquee

The home-page brand marquee (`components/sections/brands-marquee.tsx`) renders
SVG logos from this directory. If a file is missing, the marquee silently falls
back to a Barlow Condensed wordmark for that brand — so the site keeps working
without any of these files present.

## How to add a logo

1. Grab the official press / brand-asset SVG from the vendor (links below).
2. Prefer the **monochrome** or **single-color** version. Avoid versions with
   baked-in white or colored fills — the marquee colors logos via
   `currentColor`, so any baked fill will override our palette.
3. Optimize with [SVGO](https://github.com/svg/svgo) before committing.
4. Save with the exact filename listed in `brands-marquee.tsx`. The file
   appearing in this directory is what triggers the swap from wordmark to logo.

## Filenames the marquee expects

| Brand            | Filename             | Brand assets / press page |
| ---------------- | -------------------- | ------------------------- |
| Fanatec          | `fanatec.svg`        | https://fanatec.com — request via support / press |
| MOZA Racing      | `moza.svg`           | https://mozaracing.com    |
| Simagic          | `simagic.svg`        | https://www.simagic.com   |
| Asetek SimSports | `asetek.svg`         | https://www.aseteksimsports.com |
| Heusinkveld      | `heusinkveld.svg`    | https://heusinkveld.com   |
| Simucube         | `simucube.svg`       | https://www.simucube.com  |
| Sim-Lab          | `sim-lab.svg`        | https://sim-lab.eu        |
| Trak Racer       | `trak-racer.svg`     | https://trakracer.com     |
| Cube Controls    | `cube-controls.svg`  | https://www.cubecontrols.com |
| VRS DirectForce  | `vrs.svg`            | https://virtualracingschool.com |
| Ascher Racing    | `ascher.svg`         | https://ascher-racing.com |
| GSI Cockpits     | `gsi.svg`            | https://www.gsi-sim.com   |

## Trademark note

We render these under nominative fair use — framing them as "brands we build
with / compatible with," not as partners or endorsers. The caption under the
marquee on the home page makes that explicit. If we ever land a real
partnership with a vendor, swap to a "Partners" framing and follow that
vendor's brand guidelines exactly.

If a vendor objects, just delete the SVG from this directory — the marquee
will fall back to a wordmark immediately, no code changes needed.
