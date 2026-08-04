/**
 * Shared configurator types. This module must stay dependency-free —
 * it's imported by the DB schema, the rules engine, and client components.
 */

export type Platform = "pc" | "ps" | "xbox";

export const PLATFORM_LABELS: Record<Platform, string> = {
  pc: "PC",
  ps: "PlayStation",
  xbox: "Xbox",
};

export type BuildItem = {
  productId: string;
  quantity: number;
};

/** Field types an admin can define per category; drives admin forms + filters. */
export type SpecFieldType = "text" | "number" | "boolean" | "select" | "multiselect";

export type SpecField = {
  key: string;
  label: string;
  type: SpecFieldType;
  /** For select/multiselect. */
  options?: string[];
  /** Display unit, e.g. "Nm", '"' (inches). */
  unit?: string;
  required?: boolean;
  /** Shown as help text in the admin form. */
  help?: string;
};

export type SpecValues = Record<string, string | number | boolean | string[] | null>;

/** Compatibility verdict levels, PCPP-style. */
export type VerdictLevel = "incompatible" | "warning" | "note";

export type Verdict = {
  level: VerdictLevel;
  /** Stable rule identifier, e.g. "ecosystem-match". Also used in analytics. */
  rule: string;
  message: string;
  /** Product ids involved, for highlighting the offending slots. */
  productIds: string[];
  /**
   * When the message names a catalog product (e.g. a suggested adapter),
   * renderers link that name to its product page.
   */
  suggestion?: { name: string; categoryId: string; slug: string };
};
