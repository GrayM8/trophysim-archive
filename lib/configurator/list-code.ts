/**
 * Deterministic parts-list URL codec. A list's URL is a pure function of its
 * content — no DB row, no save step. Same parts, any insertion order ->
 * same code (PCPP-style determinism). Decoding yields numIds; the caller
 * resolves products and gracefully skips ids that no longer exist.
 *
 * v2 (current, emitted by encode): a compact byte stream — sentinel 0x01,
 * version 0x02, item count, then per item a varint of (delta << 1 | qtyFlag)
 * over the SORTED numIds (delta from the previous id) with an optional
 * quantity varint — converted to a BigInt and rendered in base62. Reads as
 * an opaque hash-like token: /list/2xK9mQv7bL
 *
 * v1 (legacy, still decoded): dotted tokens "1.5.Z.4Q-2" — kept so links
 * shared before the format change keep resolving.
 */

const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Sanity caps so hostile URLs can't allocate absurd lists. */
const MAX_ITEMS = 64;
const MAX_QTY = 99;
const MAX_CODE_LENGTH = 512;

const SENTINEL = 0x01; // preserves leading zeros through the BigInt round-trip
const VERSION_2 = 0x02;

export type ListItem = { numId: number; quantity?: number };
export type DecodedList = { items: { numId: number; quantity: number }[] };

/* ------------------------------------------------------------------ */
/* v2: varint byte stream <-> base62 BigInt                           */
/* ------------------------------------------------------------------ */

function pushVarint(bytes: number[], n: number) {
  if (!Number.isInteger(n) || n < 0) throw new Error(`bad varint ${n}`);
  for (;;) {
    const chunk = n & 0x7f;
    n = Math.floor(n / 128);
    if (n > 0) bytes.push(chunk | 0x80);
    else {
      bytes.push(chunk);
      return;
    }
  }
}

function readVarint(
  bytes: number[],
  at: number,
): { value: number; next: number } | null {
  let value = 0;
  let shift = 1;
  for (let i = at; i < bytes.length && i < at + 5; i++) {
    value += (bytes[i] & 0x7f) * shift;
    if ((bytes[i] & 0x80) === 0) return { value, next: i + 1 };
    shift *= 128;
  }
  return null;
}

// Base conversion via byte-array divmod — no BigInt (tsconfig target
// predates BigInt literals). The sentinel byte guarantees no leading zeros.
function bytesToBase62(bytes: number[]): string {
  let digits = [...bytes];
  let out = "";
  while (digits.length > 0) {
    let rem = 0;
    const next: number[] = [];
    for (const d of digits) {
      const acc = rem * 256 + d;
      const q = Math.floor(acc / 62);
      rem = acc % 62;
      if (next.length > 0 || q > 0) next.push(q);
    }
    out = ALPHABET[rem] + out;
    digits = next;
  }
  return out || "0";
}

function base62ToBytes(code: string): number[] | null {
  const bytes: number[] = [];
  for (const ch of code) {
    const v = ALPHABET.indexOf(ch);
    if (v === -1) return null;
    let carry = v;
    for (let i = bytes.length - 1; i >= 0; i--) {
      const acc = bytes[i] * 62 + carry;
      bytes[i] = acc & 0xff;
      carry = acc >> 8;
    }
    while (carry > 0) {
      bytes.unshift(carry & 0xff);
      carry >>= 8;
    }
  }
  return bytes;
}

/** Canonical code for a list. Duplicate numIds are merged into quantity. */
export function encodeListCode(items: ListItem[]): string {
  const byId = new Map<number, number>();
  for (const item of items) {
    const qty = Math.min(Math.max(item.quantity ?? 1, 1), MAX_QTY);
    byId.set(item.numId, (byId.get(item.numId) ?? 0) + qty);
  }
  const sorted = [...byId.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(0, MAX_ITEMS);

  const bytes: number[] = [SENTINEL, VERSION_2];
  pushVarint(bytes, sorted.length);
  let prev = 0;
  for (const [numId, rawQty] of sorted) {
    const qty = Math.min(rawQty, MAX_QTY);
    const delta = numId - prev;
    prev = numId;
    pushVarint(bytes, delta * 2 + (qty > 1 ? 1 : 0));
    if (qty > 1) pushVarint(bytes, qty);
  }
  return bytesToBase62(bytes);
}

function decodeV2(code: string): DecodedList | null {
  const bytes = base62ToBytes(code);
  if (!bytes || bytes.length < 3) return null;
  if (bytes[0] !== SENTINEL || bytes[1] !== VERSION_2) return null;
  const count = readVarint(bytes, 2);
  if (!count || count.value > MAX_ITEMS) return null;
  const items: { numId: number; quantity: number }[] = [];
  let at = count.next;
  let prev = 0;
  for (let i = 0; i < count.value; i++) {
    const packed = readVarint(bytes, at);
    if (!packed) return null;
    at = packed.next;
    const delta = Math.floor(packed.value / 2);
    if (delta <= 0 && i > 0) return null; // sorted, strictly increasing
    const numId = prev + delta;
    prev = numId;
    let quantity = 1;
    if (packed.value % 2 === 1) {
      const q = readVarint(bytes, at);
      if (!q || q.value < 2 || q.value > MAX_QTY) return null;
      quantity = q.value;
      at = q.next;
    }
    items.push({ numId, quantity });
  }
  if (at !== bytes.length) return null; // trailing garbage
  return { items };
}

/* ------------------------------------------------------------------ */
/* v1 (legacy dotted tokens) — decode only                            */
/* ------------------------------------------------------------------ */

function fromB62Token(s: string): number | null {
  if (!s.length || s.length > 8) return null;
  let n = 0;
  for (const ch of s) {
    const v = ALPHABET.indexOf(ch);
    if (v === -1) return null;
    n = n * 62 + v;
  }
  return n;
}

function decodeV1(code: string): DecodedList | null {
  const tokens = code.split(".");
  if (tokens[0] !== "1") return null;
  const items: { numId: number; quantity: number }[] = [];
  const seen = new Set<number>();
  for (const token of tokens.slice(1)) {
    if (items.length >= MAX_ITEMS) return null;
    const [idPart, qtyPart, ...rest] = token.split("-");
    if (rest.length > 0) return null;
    const numId = fromB62Token(idPart);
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

/* ------------------------------------------------------------------ */
/* Entry point                                                        */
/* ------------------------------------------------------------------ */

/** null = malformed or unsupported. Empty list decodes to []. */
export function decodeListCode(code: string): DecodedList | null {
  if (!code || code.length > MAX_CODE_LENGTH) return null;
  if (code === "1" || code.startsWith("1.")) return decodeV1(code);
  return decodeV2(code);
}
