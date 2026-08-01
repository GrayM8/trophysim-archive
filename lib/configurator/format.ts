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

export function formatPrice(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
