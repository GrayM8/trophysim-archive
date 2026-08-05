/**
 * Seed the configurator catalog: categories (straight from CATEGORY_DEFS),
 * brands, and a starter product set with real-world specs.
 *
 * Idempotent: every row has a stable, slug-derived id and upserts via
 * `onConflictDoUpdate` on the primary key, so re-running updates in place
 * instead of duplicating. Product image URLs are intentionally NOT part of
 * the update set so re-seeding never clobbers images added in the admin.
 *
 * No offers are seeded — vendors/affiliate links are added manually later.
 *
 * Usage: tsx --env-file=.env.local scripts/seed.ts
 */
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { brands, categories, products } from "@/lib/db/schema";
import { CATEGORY_DEFS } from "@/lib/configurator/specs";
import type { Platform, SpecValues } from "@/lib/configurator/types";

type BrandSeed = typeof brands.$inferInsert;
type ProductSeed = typeof products.$inferInsert;

/* ------------------------------------------------------------------ */
/* Brands                                                             */
/* ------------------------------------------------------------------ */

const BRAND_SEEDS: BrandSeed[] = [
  { id: "fanatec", name: "Fanatec", websiteUrl: "https://fanatec.com" },
  { id: "moza", name: "MOZA", websiteUrl: "https://mozaracing.com" },
  { id: "simagic", name: "Simagic", websiteUrl: "https://www.simagic.com" },
  { id: "logitech", name: "Logitech G", websiteUrl: "https://www.logitechg.com" },
  { id: "thrustmaster", name: "Thrustmaster", websiteUrl: "https://www.thrustmaster.com" },
  { id: "asetek", name: "Asetek SimSports", websiteUrl: "https://www.asetek.com/simsports/" },
  { id: "heusinkveld", name: "Heusinkveld", websiteUrl: "https://heusinkveld.com" },
  { id: "sim-lab", name: "Sim-Lab", websiteUrl: "https://sim-lab.eu" },
  { id: "next-level-racing", name: "Next Level Racing", websiteUrl: "https://nextlevelracing.com" },
  { id: "gt-omega", name: "GT Omega", websiteUrl: "https://www.gtomega.com" },
  { id: "trak-racer", name: "Trak Racer", websiteUrl: "https://trakracer.com" },
  { id: "playseat", name: "Playseat", websiteUrl: "https://www.playseat.com" },
  // Brands required by display / console / accessory products:
  { id: "samsung", name: "Samsung", websiteUrl: "https://www.samsung.com" },
  { id: "lg", name: "LG", websiteUrl: "https://www.lg.com" },
  { id: "sony", name: "Sony", websiteUrl: "https://www.playstation.com" },
  { id: "microsoft", name: "Microsoft", websiteUrl: "https://www.xbox.com" },
  { id: "dayton-audio", name: "Dayton Audio", websiteUrl: "https://www.daytonaudio.com" },
  { id: "buttkicker", name: "ButtKicker", websiteUrl: "https://thebuttkicker.com" },
  { id: "meta", name: "Meta", websiteUrl: "https://www.meta.com" },
  { id: "pimax", name: "Pimax", websiteUrl: "https://pimax.com" },
  { id: "d-box", name: "D-BOX", websiteUrl: "https://www.d-box.com" },
  { id: "pxn", name: "PXN", websiteUrl: "https://www.pxn-game.com" },
];

/* ------------------------------------------------------------------ */
/* Products                                                           */
/* ------------------------------------------------------------------ */

type ProductInput = {
  slug: string;
  name: string;
  categoryId: string;
  brandId: string;
  msrpCents: number;
  description: string;
  specs: SpecValues;
  /** Baseline platforms; console support is computed by the rules engine. */
  platforms?: Platform[];
};

function product(input: ProductInput): ProductSeed {
  return {
    id: `prod_${input.slug}`,
    slug: input.slug,
    categoryId: input.categoryId,
    brandId: input.brandId,
    name: input.name,
    status: "active",
    msrpCents: input.msrpCents,
    imageUrl: null,
    description: input.description,
    platforms: input.platforms ?? ["pc"],
    specs: input.specs,
  };
}

/* ---- Wheelbases -------------------------------------------------- */
/* Spec keys: driveType, torqueNm, ecosystem, qrType, mountPattern,
 *            psReady, xboxReady                                       */

const WHEELBASES: ProductSeed[] = [
  product({
    slug: "fanatec-csl-dd",
    name: "Fanatec CSL DD",
    categoryId: "wheelbase",
    brandId: "fanatec",
    msrpCents: 34995,
    description:
      "Entry direct-drive base with 5 Nm out of the box, upgradeable to 8 Nm with the Boost Kit 180. The usual starting point for a Fanatec build.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 5,
      ecosystem: "fanatec",
      qrType: "QR2 Lite",
      mountPattern: ["top-mount", "side-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "fanatec-gt-dd-pro",
    name: "Fanatec Gran Turismo DD Pro",
    categoryId: "wheelbase",
    brandId: "fanatec",
    msrpCents: 59995,
    description:
      "PlayStation-licensed version of the CSL DD, sold as a bundle with wheel and pedals. 5 Nm stock, 8 Nm with the Boost Kit.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 5,
      ecosystem: "fanatec",
      qrType: "QR2 Lite",
      mountPattern: ["top-mount", "side-mount"],
      psReady: true,
      xboxReady: false,
    },
  }),
  product({
    slug: "fanatec-gt-dd-extreme",
    name: "Fanatec Gran Turismo DD Extreme",
    categoryId: "wheelbase",
    brandId: "fanatec",
    msrpCents: 119995,
    description:
      "15 Nm PlayStation-licensed direct-drive bundle built on ClubSport DD+ hardware, with a GT-style wheel included.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 15,
      ecosystem: "fanatec",
      qrType: "QR2",
      mountPattern: ["top-mount", "side-mount"],
      psReady: true,
      xboxReady: false,
    },
  }),
  product({
    slug: "fanatec-clubsport-dd-plus",
    name: "Fanatec ClubSport DD+",
    categoryId: "wheelbase",
    brandId: "fanatec",
    msrpCents: 99995,
    description:
      "Fanatec's 15 Nm PlayStation-licensed enthusiast base with full-fidelity FFB. Xbox support comes from attaching an Xbox-licensed Fanatec wheel.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 15,
      ecosystem: "fanatec",
      qrType: "QR2",
      mountPattern: ["top-mount", "side-mount"],
      psReady: true,
      xboxReady: false,
    },
  }),
  product({
    slug: "moza-r3",
    name: "MOZA R3",
    categoryId: "wheelbase",
    brandId: "moza",
    msrpCents: 39900,
    description:
      "Entry 3.9 Nm direct-drive base sold as a bundle with the ES wheel and SR-P Lite pedals. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 3.9,
      ecosystem: "moza",
      qrType: "Moza QR",
      mountPattern: ["top-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "moza-r5",
    name: "MOZA R5",
    categoryId: "wheelbase",
    brandId: "moza",
    msrpCents: 34900,
    description: "Compact 5.5 Nm direct-drive base. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 5.5,
      ecosystem: "moza",
      qrType: "Moza QR",
      mountPattern: ["top-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "moza-r9",
    name: "MOZA R9",
    categoryId: "wheelbase",
    brandId: "moza",
    msrpCents: 43900,
    description:
      "9 Nm direct-drive base — the sweet spot of the MOZA lineup for most drivers. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 9,
      ecosystem: "moza",
      qrType: "Moza QR",
      mountPattern: ["top-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "moza-r12",
    name: "MOZA R12",
    categoryId: "wheelbase",
    brandId: "moza",
    msrpCents: 54900,
    description: "12 Nm direct-drive base with front- and bottom-mount options. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 12,
      ecosystem: "moza",
      qrType: "Moza QR",
      mountPattern: ["top-mount", "front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "moza-r16",
    name: "MOZA R16",
    categoryId: "wheelbase",
    brandId: "moza",
    msrpCents: 89900,
    description: "16 Nm high-torque direct-drive base. Wants a rigid aluminum-profile rig. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 16,
      ecosystem: "moza",
      qrType: "Moza QR",
      mountPattern: ["front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "moza-r21",
    name: "MOZA R21",
    categoryId: "wheelbase",
    brandId: "moza",
    msrpCents: 109900,
    description: "MOZA's 21 Nm flagship direct-drive base. Requires a rigid rig. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 21,
      ecosystem: "moza",
      qrType: "Moza QR",
      mountPattern: ["front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "simagic-alpha-mini",
    name: "Simagic Alpha Mini",
    categoryId: "wheelbase",
    brandId: "simagic",
    msrpCents: 49900,
    description: "Compact 10 Nm direct-drive base. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 10,
      ecosystem: "simagic",
      qrType: "D1 Spec",
      mountPattern: ["top-mount", "front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "simagic-alpha",
    name: "Simagic Alpha",
    categoryId: "wheelbase",
    brandId: "simagic",
    msrpCents: 69900,
    description: "15 Nm direct-drive base, the core of the Simagic lineup. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 15,
      ecosystem: "simagic",
      qrType: "D1 Spec",
      mountPattern: ["top-mount", "front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "simagic-alpha-u",
    name: "Simagic Alpha U",
    categoryId: "wheelbase",
    brandId: "simagic",
    msrpCents: 109900,
    description: "23 Nm flagship direct-drive base. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 23,
      ecosystem: "simagic",
      qrType: "D1 Spec",
      mountPattern: ["front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "logitech-g923-ps",
    name: "Logitech G923 (PlayStation)",
    categoryId: "wheelbase",
    brandId: "logitech",
    msrpCents: 39999,
    description:
      "Gear-driven wheel with TrueForce, roughly 2.2 Nm, sold with two-pedal set. PlayStation + PC SKU with fixed (non-removable) rim.",
    specs: {
      driveType: "gear",
      torqueNm: 2.2,
      ecosystem: "logitech",
      qrType: "fixed (integrated wheel)",
      mountPattern: ["top-mount"],
      psReady: true,
      xboxReady: false,
    },
  }),
  product({
    slug: "logitech-g923-xbox",
    name: "Logitech G923 (Xbox)",
    categoryId: "wheelbase",
    brandId: "logitech",
    msrpCents: 39999,
    description:
      "Gear-driven wheel with TrueForce, roughly 2.2 Nm, sold with two-pedal set. Xbox + PC SKU with fixed (non-removable) rim.",
    specs: {
      driveType: "gear",
      torqueNm: 2.2,
      ecosystem: "logitech",
      qrType: "fixed (integrated wheel)",
      mountPattern: ["top-mount"],
      psReady: false,
      xboxReady: true,
    },
  }),
  product({
    slug: "logitech-g-pro-racing-wheel-ps",
    name: "Logitech G Pro Racing Wheel (PlayStation)",
    categoryId: "wheelbase",
    brandId: "logitech",
    msrpCents: 99999,
    description:
      "Logitech's 11 Nm direct-drive wheel with TrueForce. PlayStation + PC SKU; wheel is integrated, pedals sold separately.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 11,
      ecosystem: "logitech",
      qrType: "fixed (integrated wheel)",
      mountPattern: ["top-mount"],
      psReady: true,
      xboxReady: false,
    },
  }),
  product({
    slug: "logitech-g-pro-racing-wheel-xbox",
    name: "Logitech G Pro Racing Wheel (Xbox)",
    categoryId: "wheelbase",
    brandId: "logitech",
    msrpCents: 99999,
    description:
      "Logitech's 11 Nm direct-drive wheel with TrueForce. Xbox + PC SKU; wheel is integrated, pedals sold separately.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 11,
      ecosystem: "logitech",
      qrType: "fixed (integrated wheel)",
      mountPattern: ["top-mount"],
      psReady: false,
      xboxReady: true,
    },
  }),
  product({
    slug: "thrustmaster-t818",
    name: "Thrustmaster T818",
    categoryId: "wheelbase",
    brandId: "thrustmaster",
    msrpCents: 64999,
    description: "Thrustmaster's 10 Nm direct-drive base. PC only; rim sold separately.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 10,
      ecosystem: "thrustmaster",
      qrType: "Thrustmaster QR",
      mountPattern: ["top-mount", "front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "thrustmaster-t300rs-gt",
    name: "Thrustmaster T300RS GT Edition",
    categoryId: "wheelbase",
    brandId: "thrustmaster",
    msrpCents: 44999,
    description:
      "Belt-driven PlayStation-licensed wheel bundle with three-pedal set. A long-running console staple.",
    specs: {
      driveType: "belt",
      torqueNm: 3.9,
      ecosystem: "thrustmaster",
      qrType: "Thrustmaster QR",
      mountPattern: ["top-mount"],
      psReady: true,
      xboxReady: false,
    },
  }),
  product({
    slug: "thrustmaster-tx",
    name: "Thrustmaster TX Racing Wheel",
    categoryId: "wheelbase",
    brandId: "thrustmaster",
    msrpCents: 39999,
    description: "Belt-driven Xbox-licensed wheel bundle. The Xbox counterpart to the T300.",
    specs: {
      driveType: "belt",
      torqueNm: 2.5,
      ecosystem: "thrustmaster",
      qrType: "Thrustmaster QR",
      mountPattern: ["top-mount"],
      psReady: false,
      xboxReady: true,
    },
  }),
  product({
    slug: "asetek-la-prima",
    name: "Asetek La Prima",
    categoryId: "wheelbase",
    brandId: "asetek",
    msrpCents: 59900,
    description: "12 Nm direct-drive base from Asetek SimSports. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 12,
      ecosystem: "asetek",
      qrType: "Asetek QR",
      mountPattern: ["front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "asetek-forte",
    name: "Asetek Forte",
    categoryId: "wheelbase",
    brandId: "asetek",
    msrpCents: 89900,
    description: "18 Nm direct-drive base in Asetek's mid tier. PC only.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 18,
      ecosystem: "asetek",
      qrType: "Asetek QR",
      mountPattern: ["front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
  product({
    slug: "asetek-invicta",
    name: "Asetek Invicta",
    categoryId: "wheelbase",
    brandId: "asetek",
    msrpCents: 129900,
    description: "27 Nm flagship direct-drive base. PC only; needs a very rigid rig.",
    specs: {
      driveType: "direct-drive",
      torqueNm: 27,
      ecosystem: "asetek",
      qrType: "Asetek QR",
      mountPattern: ["front-mount"],
      psReady: false,
      xboxReady: false,
    },
  }),
];

/* ---- Steering wheels --------------------------------------------- */
/* Spec keys: ecosystem, shape, diameterMm, psLicensed, xboxLicensed,
 *            displayIncluded                                          */

const WHEELS: ProductSeed[] = [
  product({
    slug: "fanatec-csl-elite-steering-wheel-wrc",
    name: "Fanatec CSL Elite Steering Wheel WRC",
    categoryId: "wheel",
    brandId: "fanatec",
    msrpCents: 19995,
    description:
      "300 mm rally-style round wheel. Xbox-licensed — attaching it makes a Fanatec base work on Xbox.",
    specs: {
      ecosystem: "fanatec",
      shape: "round",
      diameterMm: 300,
      psLicensed: true,
      xboxLicensed: true,
      displayIncluded: false,
    },
  }),
  product({
    slug: "fanatec-clubsport-steering-wheel-formula-v2-5",
    name: "Fanatec ClubSport Steering Wheel Formula V2.5",
    categoryId: "wheel",
    brandId: "fanatec",
    msrpCents: 39995,
    description:
      "270 mm carbon-fiber formula wheel with rev LEDs and flag LEDs. PS-compatible on PS-ready bases; not Xbox-licensed (that's the V2.5 X variant).",
    specs: {
      ecosystem: "fanatec",
      shape: "formula",
      diameterMm: 270,
      psLicensed: true,
      xboxLicensed: false,
      displayIncluded: false,
    },
  }),
  product({
    slug: "moza-cs-v2p",
    name: "MOZA CS V2P",
    categoryId: "wheel",
    brandId: "moza",
    msrpCents: 29900,
    description: "330 mm leather GT wheel with magnetic paddles for MOZA bases.",
    specs: {
      ecosystem: "moza",
      shape: "d-shape",
      diameterMm: 330,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: false,
    },
  }),
  product({
    slug: "moza-es",
    name: "MOZA ES",
    categoryId: "wheel",
    brandId: "moza",
    msrpCents: 9900,
    description: "Entry-level round wheel bundled with the R3/R5; also sold standalone.",
    specs: {
      ecosystem: "moza",
      shape: "round",
      diameterMm: 270,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: false,
    },
  }),
  product({
    slug: "moza-fsr",
    name: "MOZA FSR",
    categoryId: "wheel",
    brandId: "moza",
    msrpCents: 59900,
    description: "Formula wheel with integrated 4.3-inch dash display and carbon front plate.",
    specs: {
      ecosystem: "moza",
      shape: "formula",
      diameterMm: 300,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: true,
    },
  }),
  product({
    slug: "moza-ks",
    name: "MOZA KS",
    categoryId: "wheel",
    brandId: "moza",
    msrpCents: 35900,
    description: "Compact formula-style wheel with shift lights; no dash screen.",
    specs: {
      ecosystem: "moza",
      shape: "formula",
      diameterMm: 280,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: false,
    },
  }),
  product({
    slug: "simagic-gt1",
    name: "Simagic GT1",
    categoryId: "wheel",
    brandId: "simagic",
    msrpCents: 49900,
    description: "GT-style wheel for Simagic bases with magnetic shifters and dual clutch paddles.",
    specs: {
      ecosystem: "simagic",
      shape: "gt",
      diameterMm: 300,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: false,
    },
  }),
  product({
    slug: "simagic-gt-neo",
    name: "Simagic GT Neo",
    categoryId: "wheel",
    brandId: "simagic",
    msrpCents: 32900,
    description: "Round GT wheel in Simagic's mid tier.",
    specs: {
      ecosystem: "simagic",
      shape: "round",
      diameterMm: 300,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: false,
    },
  }),
  product({
    slug: "simagic-fx-pro",
    name: "Simagic FX Pro",
    categoryId: "wheel",
    brandId: "simagic",
    msrpCents: 54900,
    description: "Formula wheel with integrated data display for Simagic bases.",
    specs: {
      ecosystem: "simagic",
      shape: "formula",
      diameterMm: 290,
      psLicensed: false,
      xboxLicensed: false,
      displayIncluded: true,
    },
  }),
];

/* ---- Pedals ------------------------------------------------------ */
/* Spec keys: connection, ecosystem, pedalCount, loadCell, mountStyle  */

const PEDALS: ProductSeed[] = [
  product({
    slug: "fanatec-csl-pedals",
    name: "Fanatec CSL Pedals",
    categoryId: "pedals",
    brandId: "fanatec",
    msrpCents: 7995,
    description:
      "Entry two-pedal set that plugs into a Fanatec wheelbase. Hall sensors, no load cell; a clutch and load-cell kit are optional add-ons.",
    specs: {
      connection: "base",
      ecosystem: "fanatec",
      pedalCount: "2",
      loadCell: false,
      mountStyle: ["baseplate"],
    },
  }),
  product({
    slug: "fanatec-csl-elite-pedals-v2",
    name: "Fanatec CSL Elite Pedals V2",
    categoryId: "pedals",
    brandId: "fanatec",
    msrpCents: 29995,
    description: "Three-pedal set with load-cell brake, connecting through a Fanatec base.",
    specs: {
      connection: "base",
      ecosystem: "fanatec",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate", "heel-rest"],
    },
  }),
  product({
    slug: "fanatec-clubsport-pedals-v3",
    name: "Fanatec ClubSport Pedals V3",
    categoryId: "pedals",
    brandId: "fanatec",
    msrpCents: 39995,
    description:
      "All-metal three-pedal set with 90 kg load-cell brake and optional damper/vibration kits.",
    specs: {
      connection: "base",
      ecosystem: "fanatec",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate", "heel-rest"],
    },
  }),
  product({
    slug: "moza-sr-p",
    name: "MOZA SR-P",
    categoryId: "pedals",
    brandId: "moza",
    msrpCents: 19900,
    description: "Three-pedal set with load-cell brake that connects to a MOZA wheelbase.",
    specs: {
      connection: "base",
      ecosystem: "moza",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate", "heel-rest"],
    },
  }),
  product({
    slug: "moza-crp2",
    name: "MOZA CRP2",
    categoryId: "pedals",
    brandId: "moza",
    msrpCents: 49900,
    description: "High-end all-metal three-pedal set with load-cell brake, connecting over USB.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate", "heel-rest"],
    },
  }),
  product({
    slug: "simagic-p1000",
    name: "Simagic P1000",
    categoryId: "pedals",
    brandId: "simagic",
    msrpCents: 59900,
    description: "Modular three-pedal set with load-cell brake and optional hydraulic damper.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate"],
    },
  }),
  product({
    slug: "heusinkveld-sim-pedals-sprint",
    name: "Heusinkveld Sim Pedals Sprint",
    categoryId: "pedals",
    brandId: "heusinkveld",
    msrpCents: 68900,
    description:
      "Compact load-cell three-pedal set with high adjustability. USB; designed to bolt to a rig.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate"],
    },
  }),
  product({
    slug: "heusinkveld-sim-pedals-ultimate-plus",
    name: "Heusinkveld Sim Pedals Ultimate+",
    categoryId: "pedals",
    brandId: "heusinkveld",
    msrpCents: 129000,
    description:
      "Flagship load-cell pedal set with hydraulic damping, rated for very high brake pressures. USB.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate"],
    },
  }),
  product({
    slug: "thrustmaster-t-lcm",
    name: "Thrustmaster T-LCM",
    categoryId: "pedals",
    brandId: "thrustmaster",
    msrpCents: 22999,
    description: "Three-pedal set with load-cell brake. Connects over USB or to Thrustmaster bases.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate"],
    },
  }),
  product({
    slug: "logitech-g-pro-pedals",
    name: "Logitech G Pro Pedals",
    categoryId: "pedals",
    brandId: "logitech",
    msrpCents: 34999,
    description: "Load-cell three-pedal set for the G Pro line; USB connection.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pedalCount: "3",
      loadCell: true,
      mountStyle: ["baseplate", "heel-rest"],
    },
  }),
];

/* ---- Cockpits ---------------------------------------------------- */
/* Spec keys: construction, torqueRatingNm, wheelbaseMount,
 *            seatIncluded, monitorMountIncluded                       */

const COCKPITS: ProductSeed[] = [
  product({
    slug: "sim-lab-gt1-evo",
    name: "Sim-Lab GT1 Evo",
    categoryId: "cockpit",
    brandId: "sim-lab",
    msrpCents: 54900,
    description:
      "Popular aluminum-profile rig that handles direct-drive bases up to roughly 20 Nm. Seat and monitor mount sold separately.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 20,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "sim-lab-p1-x-pro",
    name: "Sim-Lab P1-X Pro",
    categoryId: "cockpit",
    brandId: "sim-lab",
    msrpCents: 84900,
    description:
      "Heavy-duty aluminum-profile rig built for high-torque direct drive. Seat sold separately.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 30,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "sim-lab-x1-pro",
    name: "Sim-Lab X1-Pro",
    categoryId: "cockpit",
    brandId: "sim-lab",
    msrpCents: 69900,
    description: "Mid-range aluminum-profile rig between the GT1 Evo and P1-X. Seat sold separately.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 25,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "next-level-racing-gttrack",
    name: "Next Level Racing GTtrack",
    categoryId: "cockpit",
    brandId: "next-level-racing",
    msrpCents: 79999,
    description: "Tube-frame cockpit with included GT seat, rated for direct-drive bases.",
    specs: {
      construction: "tube-frame",
      torqueRatingNm: 20,
      wheelbaseMount: ["top-mount"],
      seatIncluded: true,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "next-level-racing-f-gt",
    name: "Next Level Racing F-GT",
    categoryId: "cockpit",
    brandId: "next-level-racing",
    msrpCents: 54999,
    description:
      "Tube-frame cockpit convertible between formula and GT seating positions. Seat included.",
    specs: {
      construction: "tube-frame",
      torqueRatingNm: 15,
      wheelbaseMount: ["top-mount"],
      seatIncluded: true,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "next-level-racing-f-gt-elite",
    name: "Next Level Racing F-GT Elite",
    categoryId: "cockpit",
    brandId: "next-level-racing",
    msrpCents: 89999,
    description:
      "Aluminum-profile version of the F-GT with formula and GT positions. Seat sold separately.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 25,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "next-level-racing-wheel-stand-dd",
    name: "Next Level Racing Wheel Stand DD",
    categoryId: "cockpit",
    brandId: "next-level-racing",
    msrpCents: 24999,
    description:
      "Folding stand marketed for direct-drive bases. Fine for mid-torque setups; flexes with strong bases.",
    specs: {
      construction: "stand",
      torqueRatingNm: 15,
      wheelbaseMount: ["top-mount", "front-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "gt-omega-prime",
    name: "GT Omega Prime",
    categoryId: "cockpit",
    brandId: "gt-omega",
    msrpCents: 59999,
    description: "Aluminum-profile cockpit; sold as frame-only or bundled with a seat.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 25,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "trak-racer-tr8-pro",
    name: "Trak Racer TR8 Pro",
    categoryId: "cockpit",
    brandId: "trak-racer",
    msrpCents: 59999,
    description: "Aluminum-profile cockpit rated for direct-drive bases. Seat sold separately.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 25,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "trak-racer-tr160",
    name: "Trak Racer TR160",
    categoryId: "cockpit",
    brandId: "trak-racer",
    msrpCents: 99999,
    description:
      "Flagship 160-series aluminum-profile rig for high-torque direct drive. Seat sold separately.",
    specs: {
      construction: "aluminum-profile",
      torqueRatingNm: 30,
      wheelbaseMount: ["front-mount", "top-mount", "side-mount"],
      seatIncluded: false,
      monitorMountIncluded: false,
    },
  }),
  product({
    slug: "playseat-trophy",
    name: "Playseat Trophy",
    categoryId: "cockpit",
    brandId: "playseat",
    msrpCents: 59900,
    description:
      "Compact tube-frame cockpit with integrated ActiFit seat, rated for direct-drive bases up to about 25 Nm.",
    specs: {
      construction: "tube-frame",
      torqueRatingNm: 25,
      wheelbaseMount: ["top-mount"],
      seatIncluded: true,
      monitorMountIncluded: false,
    },
  }),
];

/* ---- Seats ------------------------------------------------------- */
/* Spec keys: style, sideMountCompatible, recline                      */

const SEATS: ProductSeed[] = [
  product({
    slug: "sim-lab-speed-1",
    name: "Sim-Lab Speed 1",
    categoryId: "seat",
    brandId: "sim-lab",
    msrpCents: 29900,
    description: "Fixed-back GT bucket seat for aluminum-profile rigs; side-mount brackets available.",
    specs: {
      style: "gt",
      sideMountCompatible: true,
      recline: false,
    },
  }),
  product({
    slug: "gt-omega-rs9",
    name: "GT Omega RS9",
    categoryId: "seat",
    brandId: "gt-omega",
    msrpCents: 24999,
    description: "Reclinable GT-style seat commonly paired with GT Omega and profile rigs.",
    specs: {
      style: "gt",
      sideMountCompatible: true,
      recline: true,
    },
  }),
];

/* ---- Displays ---------------------------------------------------- */
/* Spec keys: kind, sizeInches, resolution, refreshHz                  */

const DISPLAYS: ProductSeed[] = [
  product({
    slug: "samsung-odyssey-g9-49",
    name: "Samsung Odyssey G9 (49-inch)",
    categoryId: "display",
    brandId: "samsung",
    msrpCents: 129999,
    description: "49-inch 32:9 super-ultrawide, a popular single-screen alternative to triples.",
    specs: {
      kind: "ultrawide",
      sizeInches: 49,
      resolution: "5120×1440",
      refreshHz: 240,
    },
  }),
  product({
    slug: "samsung-odyssey-g7-32",
    name: "Samsung Odyssey G7 (32-inch)",
    categoryId: "display",
    brandId: "samsung",
    msrpCents: 69999,
    description: "32-inch 1440p 240 Hz curved monitor; also a common triple-screen candidate.",
    specs: {
      kind: "single-monitor",
      sizeInches: 32,
      resolution: "2560×1440",
      refreshHz: 240,
    },
  }),
  product({
    slug: "lg-ultragear-27gp850",
    name: "LG UltraGear 27GP850",
    categoryId: "display",
    brandId: "lg",
    msrpCents: 39999,
    description: "27-inch 1440p 165 Hz IPS monitor; a value pick for singles or triples.",
    specs: {
      kind: "single-monitor",
      sizeInches: 27,
      resolution: "2560×1440",
      refreshHz: 165,
    },
  }),
  product({
    slug: "lg-c3-oled-65",
    name: "LG C3 OLED (65-inch)",
    categoryId: "display",
    brandId: "lg",
    msrpCents: 169999,
    description: "65-inch 4K 120 Hz OLED TV; a big-screen option for console and living-room setups.",
    specs: {
      kind: "tv",
      sizeInches: 65,
      resolution: "3840×2160",
      refreshHz: 120,
    },
  }),
];

/* ---- Shifters ---------------------------------------------------- */
/* Spec keys: connection, ecosystem, pattern                           */

const SHIFTERS: ProductSeed[] = [
  product({
    slug: "fanatec-clubsport-shifter-sq-v1-5",
    name: "Fanatec ClubSport Shifter SQ V1.5",
    categoryId: "shifter",
    brandId: "fanatec",
    msrpCents: 25995,
    description: "Switchable H-pattern / sequential shifter that connects through a Fanatec base.",
    specs: {
      connection: "base",
      ecosystem: "fanatec",
      pattern: "both",
    },
  }),
  product({
    slug: "moza-hgp",
    name: "MOZA HGP",
    categoryId: "shifter",
    brandId: "moza",
    msrpCents: 11900,
    description: "H-pattern shifter with USB connection.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pattern: "h-pattern",
    },
  }),
  product({
    slug: "thrustmaster-th8s",
    name: "Thrustmaster TH8S",
    categoryId: "shifter",
    brandId: "thrustmaster",
    msrpCents: 6999,
    description: "Budget H-pattern shifter with USB connection.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      pattern: "h-pattern",
    },
  }),
  product({
    slug: "logitech-driving-force-shifter",
    name: "Logitech Driving Force Shifter",
    categoryId: "shifter",
    brandId: "logitech",
    msrpCents: 5999,
    description: "H-pattern shifter that plugs into Logitech wheels (G29/G920/G923).",
    specs: {
      connection: "base",
      ecosystem: "logitech",
      pattern: "h-pattern",
    },
  }),
];

/* ---- Handbrakes -------------------------------------------------- */
/* Spec keys: connection, ecosystem, loadCell                          */

const HANDBRAKES: ProductSeed[] = [
  product({
    slug: "moza-hbp",
    name: "MOZA HBP",
    categoryId: "handbrake",
    brandId: "moza",
    msrpCents: 9900,
    description: "USB handbrake with adjustable travel for drift and rally builds.",
    specs: {
      connection: "usb",
      ecosystem: "universal",
      loadCell: false,
    },
  }),
  product({
    slug: "fanatec-clubsport-handbrake-v1-5",
    name: "Fanatec ClubSport Handbrake V1.5",
    categoryId: "handbrake",
    brandId: "fanatec",
    msrpCents: 12995,
    description: "Analog handbrake that connects through a Fanatec wheelbase or pedals.",
    specs: {
      connection: "base",
      ecosystem: "fanatec",
      loadCell: false,
    },
  }),
];

/* ---- PCs & consoles ---------------------------------------------- */
/* Spec keys: kind, cpu, gpu, ramGb, tripleReady                       */
/* No gaming-PC placeholders — consoles only for now.                  */

const COMPUTE: ProductSeed[] = [
  product({
    slug: "sony-playstation-5",
    name: "Sony PlayStation 5",
    categoryId: "compute",
    brandId: "sony",
    msrpCents: 49999,
    platforms: ["ps"],
    description: "Sony's current-generation console for Gran Turismo and PS-licensed wheels.",
    specs: {
      kind: "ps5",
      cpu: "AMD Zen 2 (8-core)",
      gpu: "AMD RDNA 2",
      ramGb: 16,
      tripleReady: false,
    },
  }),
  product({
    slug: "microsoft-xbox-series-x",
    name: "Microsoft Xbox Series X",
    categoryId: "compute",
    brandId: "microsoft",
    msrpCents: 59999,
    platforms: ["xbox"],
    description: "Microsoft's current-generation console for Forza and Xbox-licensed wheels.",
    specs: {
      kind: "xbox-series-x",
      cpu: "AMD Zen 2 (8-core)",
      gpu: "AMD RDNA 2",
      ramGb: 16,
      tripleReady: false,
    },
  }),
];

/* ---- Accessories ------------------------------------------------- */
/* Spec keys: accessoryType, connection                                */

const ACCESSORIES: ProductSeed[] = [
  product({
    slug: "sim-lab-keyboard-tray",
    name: "Sim-Lab Keyboard Tray",
    categoryId: "accessory",
    brandId: "sim-lab",
    msrpCents: 7900,
    description: "Adjustable keyboard and mouse tray for aluminum-profile rigs.",
    specs: {
      accessoryType: "keyboard-tray",
      connection: "none",
    },
  }),
];

/* ---- Pedal add-ons ----------------------------------------------- */
/* Spec keys: addonType, forEcosystem                                  */

const PEDAL_ADDONS: ProductSeed[] = [
  product({
    slug: "fanatec-csl-pedals-brake-performance-kit",
    name: "Fanatec CSL Pedals Brake Performance Kit",
    categoryId: "pedal-addon",
    brandId: "fanatec",
    msrpCents: 1995,
    description:
      "Stiffer brake feel for the CSL Pedals via progressive elastomer springs.",
    specs: { addonType: "brake-performance-kit", forEcosystem: "fanatec" },
  }),
  product({
    slug: "fanatec-clubsport-v3-damper-kit",
    name: "Fanatec ClubSport Pedals V3 Damper Kit",
    categoryId: "pedal-addon",
    brandId: "fanatec",
    msrpCents: 7995,
    description:
      "Hydraulic damper for the ClubSport V3 throttle or brake for smoother, more realistic travel.",
    specs: { addonType: "damper", forEcosystem: "fanatec" },
  }),
  product({
    slug: "heusinkveld-sprint-base-plate",
    name: "Heusinkveld Sim Pedals Sprint Base Plate",
    categoryId: "pedal-addon",
    brandId: "heusinkveld",
    msrpCents: 9500,
    description:
      "Mounting base plate that sets the Sprint pedals at the correct angle on flat surfaces.",
    specs: { addonType: "baseplate", forEcosystem: "heusinkveld" },
  }),
];

/* ---- Monitor mounts ----------------------------------------------- */
/* Spec keys: mountType, maxScreens, maxSizeInches, vesa               */

const MONITOR_MOUNTS: ProductSeed[] = [
  product({
    slug: "next-level-racing-free-standing-monitor-stand",
    name: "Next Level Racing Free Standing Monitor Stand",
    categoryId: "monitor-mount",
    brandId: "next-level-racing",
    msrpCents: 24999,
    description:
      "Freestanding single-monitor stand that decouples the display from the rig.",
    specs: {
      mountType: "freestanding",
      maxScreens: "1",
      maxSizeInches: 65,
      vesa: "up to 600×400",
    },
  }),
  product({
    slug: "next-level-racing-free-standing-triple-monitor-stand",
    name: "Next Level Racing Free Standing Triple Monitor Stand",
    categoryId: "monitor-mount",
    brandId: "next-level-racing",
    msrpCents: 39999,
    description:
      "Freestanding triple stand with independently adjustable side wings.",
    specs: {
      mountType: "freestanding",
      maxScreens: "3",
      maxSizeInches: 32,
      vesa: "up to 400×400",
    },
  }),
  product({
    slug: "sim-lab-triple-monitor-mount",
    name: "Sim-Lab Triple Monitor Mount",
    categoryId: "monitor-mount",
    brandId: "sim-lab",
    msrpCents: 23900,
    description:
      "Rig-integrated aluminum-profile triple mount for Sim-Lab cockpits.",
    specs: {
      mountType: "integrated",
      maxScreens: "3",
      maxSizeInches: 32,
      vesa: "up to 400×400",
    },
  }),
];

/* ---- VR headsets --------------------------------------------------- */
/* Spec keys: resolutionPerEye, refreshHz, fovDegrees, tracking,
 *            connection                                                */

const VR_HEADSETS: ProductSeed[] = [
  product({
    slug: "meta-quest-3",
    name: "Meta Quest 3",
    categoryId: "vr",
    brandId: "meta",
    msrpCents: 49999,
    description:
      "Standalone headset that also does PC VR over Link or Air Link — the most common sim racing entry into VR.",
    specs: {
      resolutionPerEye: "2064×2208",
      refreshHz: 120,
      fovDegrees: 110,
      tracking: "inside-out",
      connection: "wireless",
    },
  }),
  product({
    slug: "meta-quest-3s",
    name: "Meta Quest 3S",
    categoryId: "vr",
    brandId: "meta",
    msrpCents: 29999,
    description:
      "Budget Quest with the same chipset as Quest 3 at a lower-resolution panel.",
    specs: {
      resolutionPerEye: "1832×1920",
      refreshHz: 120,
      fovDegrees: 96,
      tracking: "inside-out",
      connection: "wireless",
    },
  }),
  product({
    slug: "pimax-crystal-light",
    name: "Pimax Crystal Light",
    categoryId: "vr",
    brandId: "pimax",
    msrpCents: 69900,
    description:
      "High-resolution PC-only headset popular with sim racers chasing visual clarity.",
    specs: {
      resolutionPerEye: "2880×2880",
      refreshHz: 120,
      fovDegrees: 115,
      tracking: "inside-out",
      connection: "displayport",
    },
  }),
];

/* ---- Button boxes -------------------------------------------------- */
/* Spec keys: connection, inputs, hasDisplay, mount                     */

const BUTTON_BOXES: ProductSeed[] = [
  product({
    slug: "pxn-cb1",
    name: "PXN CB1 Button Box",
    categoryId: "button-box",
    brandId: "pxn",
    msrpCents: 6999,
    description:
      "Entry USB button box with a mix of buttons, toggles, and rotary encoders.",
    specs: {
      connection: "usb",
      inputs: 32,
      hasDisplay: false,
      mount: "desk",
    },
  }),
];

/* ---- Haptics ------------------------------------------------------- */
/* Spec keys: hapticType, units, powerW, ampIncluded, mountLocation     */

const HAPTIC_UNITS: ProductSeed[] = [
  product({
    slug: "dayton-audio-bst-1",
    name: "Dayton Audio BST-1",
    categoryId: "haptics",
    brandId: "dayton-audio",
    msrpCents: 12999,
    description:
      "High-power bass shaker for seat-mounted tactile feedback. Requires a separate amplifier.",
    specs: {
      hapticType: "bass-shaker",
      units: 1,
      powerW: 50,
      ampIncluded: false,
      mountLocation: ["seat"],
    },
  }),
  product({
    slug: "buttkicker-gamer-plus",
    name: "ButtKicker Gamer Plus",
    categoryId: "haptics",
    brandId: "buttkicker",
    msrpCents: 32999,
    description:
      "Self-contained bass shaker with its own amplifier — clamp it to the seat or chassis and go.",
    specs: {
      hapticType: "bass-shaker",
      units: 1,
      powerW: 90,
      ampIncluded: true,
      mountLocation: ["seat", "chassis"],
    },
  }),
];

/* ---- Motion systems ------------------------------------------------ */
/* Spec keys: motionType, dof, actuators, travelMm, payloadKg           */

const MOTION_SYSTEMS: ProductSeed[] = [
  product({
    slug: "next-level-racing-motion-platform-v3",
    name: "Next Level Racing Motion Platform V3",
    categoryId: "motion",
    brandId: "next-level-racing",
    msrpCents: 349900,
    description:
      "Under-seat motion platform simulating pitch and roll — the most accessible route into motion.",
    specs: {
      motionType: "seat-mover",
      dof: "2",
      actuators: 2,
      payloadKg: 130,
    },
  }),
  product({
    slug: "next-level-racing-traction-plus",
    name: "Next Level Racing Traction Plus Platform",
    categoryId: "motion",
    brandId: "next-level-racing",
    msrpCents: 299900,
    description:
      "Adds traction-loss (yaw) movement under a compatible NLR cockpit — pairs with the Motion Platform.",
    specs: {
      motionType: "traction-loss",
      dof: "2",
      actuators: 2,
      payloadKg: 200,
    },
  }),
  product({
    slug: "d-box-g5-4250i",
    name: "D-BOX G5 4250i Haptic System",
    categoryId: "motion",
    brandId: "d-box",
    msrpCents: 1490000,
    description:
      "Four-actuator full-rig motion and haptics with 1.5 in of travel — reference-grade immersion, professional install strongly recommended.",
    specs: {
      motionType: "actuator-platform",
      dof: "3",
      actuators: 4,
      travelMm: 38,
      payloadKg: 400,
    },
  }),
];

/* ---- Adapters & hubs ----------------------------------------------- */
/* Spec keys: adapterType, fromEcosystem, toEcosystem                   */

const ADAPTERS: ProductSeed[] = [
  product({
    slug: "fanatec-podium-hub",
    name: "Fanatec Podium Hub",
    categoryId: "adapter",
    brandId: "fanatec",
    msrpCents: 19995,
    description:
      "Mounts third-party wheels with a standard 50.8/70 mm bolt pattern on Fanatec bases, with button-module support.",
    specs: {
      adapterType: "wheel-hub",
      fromEcosystem: "universal",
      toEcosystem: "fanatec",
    },
  }),
  product({
    slug: "moza-universal-hub",
    name: "MOZA Universal Hub",
    categoryId: "adapter",
    brandId: "moza",
    msrpCents: 8900,
    description:
      "Adapts standard-bolt-pattern third-party wheels to the MOZA quick release.",
    specs: {
      adapterType: "wheel-hub",
      fromEcosystem: "universal",
      toEcosystem: "moza",
    },
  }),
  product({
    slug: "fanatec-clubsport-usb-adapter",
    name: "Fanatec ClubSport USB Adapter",
    categoryId: "adapter",
    brandId: "fanatec",
    msrpCents: 3995,
    description:
      "Runs Fanatec base-connected pedals or shifters directly over USB — no Fanatec wheelbase required.",
    specs: {
      adapterType: "usb-conversion",
      fromEcosystem: "fanatec",
    },
  }),
];

const PRODUCT_SEEDS: ProductSeed[] = [
  ...WHEELBASES,
  ...WHEELS,
  ...PEDALS,
  ...PEDAL_ADDONS,
  ...COCKPITS,
  ...SEATS,
  ...DISPLAYS,
  ...MONITOR_MOUNTS,
  ...VR_HEADSETS,
  ...SHIFTERS,
  ...HANDBRAKES,
  ...BUTTON_BOXES,
  ...HAPTIC_UNITS,
  ...MOTION_SYSTEMS,
  ...COMPUTE,
  ...ADAPTERS,
  ...ACCESSORIES,
];

/* ------------------------------------------------------------------ */
/* Seed                                                               */
/* ------------------------------------------------------------------ */

async function main() {
  // Categories — canonical definitions come from CATEGORY_DEFS.
  await db
    .insert(categories)
    .values(
      CATEGORY_DEFS.map((def) => ({
        id: def.id,
        name: def.name,
        singular: def.singular,
        description: def.description,
        sortOrder: def.sortOrder,
        required: def.required,
        multi: def.multi,
        specFields: def.specFields,
      })),
    )
    .onConflictDoUpdate({
      target: categories.id,
      set: {
        name: sql`excluded.name`,
        singular: sql`excluded.singular`,
        description: sql`excluded.description`,
        sortOrder: sql`excluded.sort_order`,
        required: sql`excluded.required`,
        multi: sql`excluded.multi`,
        specFields: sql`excluded.spec_fields`,
      },
    });

  // Brands.
  await db
    .insert(brands)
    .values(BRAND_SEEDS)
    .onConflictDoUpdate({
      target: brands.id,
      set: {
        name: sql`excluded.name`,
        websiteUrl: sql`excluded.website_url`,
      },
    });

  // Products. imageUrl is deliberately absent from the update set so a
  // re-seed never wipes images uploaded through the admin.
  await db
    .insert(products)
    .values(PRODUCT_SEEDS)
    .onConflictDoUpdate({
      target: products.id,
      set: {
        slug: sql`excluded.slug`,
        categoryId: sql`excluded.category_id`,
        brandId: sql`excluded.brand_id`,
        name: sql`excluded.name`,
        status: sql`excluded.status`,
        msrpCents: sql`excluded.msrp_cents`,
        description: sql`excluded.description`,
        platforms: sql`excluded.platforms`,
        specs: sql`excluded.specs`,
        updatedAt: sql`now()`,
      },
    });

  // Summary.
  const perCategory = new Map<string, number>();
  for (const p of PRODUCT_SEEDS) {
    perCategory.set(p.categoryId, (perCategory.get(p.categoryId) ?? 0) + 1);
  }

  console.log("Seed complete.");
  console.log(`  categories: ${CATEGORY_DEFS.length}`);
  console.log(`  brands:     ${BRAND_SEEDS.length}`);
  console.log(`  products:   ${PRODUCT_SEEDS.length}`);
  for (const def of CATEGORY_DEFS) {
    console.log(`    ${def.id}: ${perCategory.get(def.id) ?? 0}`);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
