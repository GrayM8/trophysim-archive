/** Client-safe formatting helpers (no db imports). */

/**
 * Product names in the catalog include the brand ("MOZA R12"). In contexts
 * that already show the brand as an eyebrow/label, strip the leading brand
 * to avoid "MOZA — MOZA R12".
 */
export function productDisplayName(name: string, brandName: string): string {
  return name.toLowerCase().startsWith(`${brandName.toLowerCase()} `)
    ? name.slice(brandName.length + 1)
    : name;
}

import type { SpecField, SpecValues } from "./types";

/**
 * Spec option values are stored as lowercase slugs ("direct-drive",
 * "fanatec"). Humanize for display: known tokens get proper casing, the
 * rest get hyphens → spaces + a leading capital.
 */
const SPECIAL_TOKENS: Record<string, string> = {
  moza: "MOZA",
  gt: "GT",
  usb: "USB",
  tv: "TV",
  vr: "VR",
  ps5: "PS5",
  "gaming-pc": "Gaming PC",
  "xbox-series-x": "Xbox Series X",
  "h-pattern": "H-pattern",
  "d-shape": "D-shape",
};

export function humanizeSpecValue(raw: string): string {
  const special = SPECIAL_TOKENS[raw.toLowerCase()];
  if (special) return special;
  const text = raw.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Human-readable value for one spec field ("" when unset). */
export function formatSpecValue(field: SpecField, specs: SpecValues): string {
  const value = specs[field.key];
  if (value === undefined || value === null || value === "") return "";
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (Array.isArray(value)) return value.map(humanizeSpecValue).join(", ");
  if (field.type === "select") return humanizeSpecValue(String(value));
  return `${value}${field.unit ? ` ${field.unit}` : ""}`;
}

/**
 * The spec fields worth showing as table columns for a category — skips
 * free-text fields, keeps the declared order.
 */
export function columnSpecFields(fields: SpecField[], max: number): SpecField[] {
  return fields.filter((f) => f.type !== "text").slice(0, max);
}

export function formatPrice(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
