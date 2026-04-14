/**
 * Canonical founder identity data. Used by:
 *   - app/about/page.tsx — pulls LinkedIn / website URLs into the founder cards
 *   - lib/seo.ts          — emits Person JSON-LD schemas tied to the business
 *
 * If a founder changes role or links, update this file only.
 */
export type Founder = {
  /** Stable id used in schema @id and React keys. */
  id: "mark" | "gray" | "dylan";
  /** Full name. */
  name: string;
  /** TrophySim job title (matches Schema.org Person.jobTitle). */
  jobTitle: string;
  /** LinkedIn profile URL. Will appear in sameAs. */
  linkedin: string;
  /** Optional personal website URL. Will appear in sameAs. */
  website?: string;
  /**
   * Affiliations / past programs. Surfaced as alumniOf in the schema —
   * helps Google connect the founder to other known entities for E-E-A-T.
   */
  alumniOf: string[];
};

export const founders: Founder[] = [
  {
    id: "mark",
    name: "Mark Yuan",
    jobTitle: "Co-founder & CEO, Trophy Sim Solutions",
    linkedin: "https://www.linkedin.com/in/mark-yuan-6a2310385/",
    alumniOf: ["Longhorn Baja Racing", "The University of Texas at Austin"],
  },
  {
    id: "gray",
    name: "Gray Marshall",
    jobTitle: "Co-founder & CTO, Trophy Sim Solutions",
    linkedin: "https://www.linkedin.com/in/graymarshall/",
    website: "https://www.graymarshall.dev/",
    alumniOf: [
      "Longhorn Racing",
      "Longhorn Sim Racing",
      "PitLane Systems",
      "The University of Texas at Austin",
    ],
  },
  {
    id: "dylan",
    name: "Dylan Foley",
    // TODO: title is a placeholder — Mark to confirm Dylan's actual title.
    jobTitle: "Co-founder & CDO, Trophy Sim Solutions",
    linkedin: "https://www.linkedin.com/in/dylanwfoley/",
    alumniOf: [
      "Longhorn Sim Racing",
      "Sandia National Laboratories",
      "The University of Texas at Austin",
    ],
  },
];
