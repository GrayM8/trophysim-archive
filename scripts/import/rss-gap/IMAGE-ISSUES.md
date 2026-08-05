# Product image health — sweep + resolution (Aug 5, 2026)

All 531 product image URLs were health-checked after the accessory-page
optimizer 500s. Resolution:

## Fixed (1)

- `next-level-racing-free-standing-monitor-stand` — typo'd URL (`FFree-…`)
  corrected to the working file.

## Nulled — need re-sourcing (6)

Image URL removed (product renders the category-icon placeholder). Re-source
via the admin Image upload (Blob) or a working manufacturer URL:

- `mme-simsport-sequential-shifter-evo2` — mme-motorsport.com DNS dead from US
- `rexing-gt-steering-wheel-timun-v1-1` — rexing.eu DNS dead from US
- `rexing-formula-steering-wheel-mayaris-2` — rexing.eu DNS dead from US
- `chillblast-sim-racing-ultra-ryzen-7-rtx-5080-pc` — 404 (was a logo placeholder anyway)
- `chillblast-ryzen-5-9600x-rtx-5070-pre-built-gaming-pc` — 404 (same)
- `chillblast-sim-racing-core-ryzen-5-rtx-5060-pc` — 404 (same)

## Flaky DNS — kept, consider re-hosting (24 images)

`oss.conspit.com` (Conspit) and `us.e-pxn.com` (PXN) intermittently SERVFAIL
from the US (both resolved fine on re-probe minutes after failing). The
image-optimizer cache smooths this in prod after first load, but occasional
dev-console `EAI_AGAIN` errors and cold-cache misses are expected. For
permanence: re-upload these through the admin product form (lands on our
Blob store).

## Bot-blocked but working (15)

`cubecontrols.com` (14) and `us.ompracing.com` (1) return 403 to non-browser
clients; they serve real browsers and the Next image optimizer fine. No
action.
