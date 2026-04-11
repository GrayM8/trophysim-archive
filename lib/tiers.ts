/**
 * Canonical tier data. Imported by:
 *   - components/sections/package-teaser.tsx (home page short view)
 *   - components/sections/package-tiers.tsx  (services page detailed view)
 *   - lib/seo.ts                              (Service JSON-LD schemas)
 *
 * If Mark changes the tier names or specs, update this file only.
 */
export type Tier = {
  /** Internal + display name (Trophy Premium / Max / Ultra). */
  name: string;
  /** One-line tagline shown under the name. */
  summary: string;
  /** Full paragraph description for the detailed view and SEO schema. */
  description: string;
  /** Three short bullets for the home-page teaser card. */
  shortBullets: string[];
  /** Five detailed bullets for the services-page tier card. */
  detailedBullets: string[];
  /** True for the "Most popular" featured slot. Exactly one tier should be true. */
  popular?: boolean;
};

export const tiers: Tier[] = [
  {
    name: "Trophy Premium",
    summary: "Entry-level commercial install.",
    description:
      "Recognizable brands, reliable hardware, clean look. Ideal for gyms, offices, and casual venues that want a quality sim experience without a flagship price point.",
    shortBullets: [
      "5Nm direct-drive wheelbase",
      "Load-cell pedals",
      "Single ultrawide display",
    ],
    detailedBullets: [
      "Fanatec CSL DD 5Nm wheelbase",
      "Load-cell pedal set",
      "Single 34\u2033 curved ultrawide",
      "Playseat Formula cockpit frame",
      "Pre-tuned software profile per title",
    ],
  },
  {
    name: "Trophy Max",
    summary: "The commercial standard.",
    description:
      "Strong hardware across the board. Looks and feels premium to anyone who sits in it. Triple-screen geometry calibrated to driver eye position \u2014 built for corporate rec spaces, entertainment venues, and training facilities.",
    shortBullets: [
      "High-torque DD wheelbase",
      "Triple-screen or ultrawide",
      "Premium pedal set",
    ],
    detailedBullets: [
      "Fanatec DD+ / Moza R9 / Simagic Alpha Mini",
      "Clubsport V3 or equivalent pedals",
      "32\u2033 triple screens, geometry-correct",
      "Sim-Lab GT1 EVO or F-GT Elite frame",
      "Custom-tuned FFB curves per title",
    ],
    popular: true,
  },
  {
    name: "Trophy Ultra",
    summary: "Flagship spec.",
    description:
      "Best-in-class hardware in every slot. For high-end venues, automotive showrooms, and flagship installs where the rig is a centrepiece \u2014 not an afterthought.",
    shortBullets: [
      "Top-tier DD + premium wheel",
      "Triple 32\u2033 1440p matched set",
      "Heusinkveld pedals + full calibration",
    ],
    detailedBullets: [
      "Simagic Alpha U / Fanatec DD+ high torque",
      "Heusinkveld Sprint or Ultimate+ pedals",
      "Triple 32\u2033 1440p 165Hz matched set",
      "Sim-Lab P1-X aluminium profile cockpit",
      "Enterprise calibration + maintenance plan",
    ],
  },
];
