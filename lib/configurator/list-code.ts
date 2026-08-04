/**
 * Deterministic parts-list URL codec. A list's URL is a pure function of its
 * content — no DB row, no save step. The code encodes each product's compact
 * `numId` (serial column used only here) in base62, sorted ascending, joined
 * with "." after a leading version token. Quantity > 1 is a "-N" suffix.
 *
 *   []                            -> "1"
 *   [{numId: 61}]                 -> "1.z"
 *   [{numId: 62}, {numId: 7, quantity: 3}] -> "1.7-3.10"
 *
 * Same parts, any insertion order -> same code (PCPP-style determinism).
 * Decoding is offline-safe: it yields numIds; the caller resolves products
 * and gracefully skips ids that no longer exist.
 */

const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const VERSION = "1";
/** Sanity caps so hostile URLs can't allocate absurd lists. */
const MAX_ITEMS = 64;
const MAX_QTY = 99;

export type ListItem = { numId: number; quantity?: number };

function toB62(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new Error(`bad numId ${n}`);
  if (n === 0) return "0";
  let s = "";
  while (n > 0) {
    s = ALPHABET[n % 62] + s;
    n = Math.floor(n / 62);
  }
  return s;
}

function fromB62(s: string): number | null {
  if (!s.length || s.length > 8) return null;
  let n = 0;
  for (const ch of s) {
    const v = ALPHABET.indexOf(ch);
    if (v === -1) return null;
    n = n * 62 + v;
  }
  return n;
}

/** Canonical code for a list. Duplicate numIds are merged into quantity. */
export function encodeListCode(items: ListItem[]): string {
  const byId = new Map<number, number>();
  for (const item of items) {
    const qty = Math.min(Math.max(item.quantity ?? 1, 1), MAX_QTY);
    byId.set(item.numId, (byId.get(item.numId) ?? 0) + qty);
  }
  const tokens = [...byId.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(0, MAX_ITEMS)
    .map(([numId, qty]) =>
      qty > 1 ? `${toB62(numId)}-${Math.min(qty, MAX_QTY)}` : toB62(numId),
    );
  return [VERSION, ...tokens].join(".");
}

/** null = malformed or unsupported version. Empty list decodes to []. */
export function decodeListCode(
  code: string,
): { items: { numId: number; quantity: number }[] } | null {
  if (code.length > 512) return null;
  const tokens = code.split(".");
  if (tokens[0] !== VERSION) return null;
  const items: { numId: number; quantity: number }[] = [];
  const seen = new Set<number>();
  for (const token of tokens.slice(1)) {
    if (items.length >= MAX_ITEMS) return null;
    const [idPart, qtyPart, ...rest] = token.split("-");
    if (rest.length > 0) return null;
    const numId = fromB62(idPart);
    if (numId === null || seen.has(numId)) return null;
    let quantity = 1;
    if (qtyPart !== undefined) {
      quantity = Number.parseInt(qtyPart, 10);
      if (!Number.isInteger(quantity) || quantity < 2 || quantity > MAX_QTY)
        return null;
      if (String(quantity) !== qtyPart) return null;
    }
    seen.add(numId);
    items.push({ numId, quantity });
  }
  return { items };
}
