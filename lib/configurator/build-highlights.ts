import type { Product } from "@/lib/db/schema";
import type { Platform } from "./types";

/**
 * Card-level derivations from a build's resolved parts: a cover image when
 * the owner hasn't uploaded photos, and a compact line of top-level spec
 * highlights ("23 Nm direct drive · load-cell pedals · 49″ ultrawide").
 *
 * Pure module — no DB access. Spec keys read here are the canonical ones
 * from lib/configurator/specs.ts (keys are load-bearing; do not rename).
 */

export type BuildPart = Pick<Product, "categoryId" | "imageUrl" | "specs">;

/** Best equipment shot to stand in for a missing build photo. */
const COVER_PRIORITY = ["wheelbase", "cockpit", "display", "seat"];

export function equipmentCover(parts: BuildPart[]): string | null {
  for (const categoryId of COVER_PRIORITY) {
    const hit = parts.find((p) => p.categoryId === categoryId && p.imageUrl);
    if (hit?.imageUrl) return hit.imageUrl;
  }
  return parts.find((p) => p.imageUrl)?.imageUrl ?? null;
}

function spec<T>(part: BuildPart | undefined, key: string): T | undefined {
  const v = part?.specs?.[key];
  return v === null || v === undefined ? undefined : (v as T);
}

/** Numeric spec, tolerating admin-entered strings. */
function num(part: BuildPart | undefined, key: string): number | undefined {
  const v = spec<unknown>(part, key);
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function first(parts: BuildPart[], categoryId: string): BuildPart | undefined {
  return parts.find((p) => p.categoryId === categoryId);
}

const DRIVE_LABELS: Record<string, string> = {
  "direct-drive": "direct drive",
  belt: "belt drive",
  gear: "gear drive",
};

function wheelbaseHighlight(parts: BuildPart[]): string | undefined {
  const wb = first(parts, "wheelbase");
  if (!wb) return undefined;
  const torque = num(wb, "torqueNm");
  const drive = spec<string>(wb, "driveType");
  const driveLabel = drive ? (DRIVE_LABELS[drive] ?? drive) : undefined;
  if (torque && driveLabel) return `${torque} Nm ${driveLabel}`;
  if (torque) return `${torque} Nm wheelbase`;
  if (driveLabel) return `${driveLabel} wheelbase`;
  return undefined;
}

function pedalsHighlight(parts: BuildPart[]): string | undefined {
  const pedals = first(parts, "pedals");
  if (!pedals) return undefined;
  if (spec<boolean>(pedals, "loadCell") === true) return "load-cell pedals";
  const count = spec<string | number>(pedals, "pedalCount");
  return count ? `${count}-pedal set` : undefined;
}

function displayHighlight(parts: BuildPart[]): string | undefined {
  const display = first(parts, "display");
  if (display) {
    const kind = spec<string>(display, "kind");
    const size = num(display, "sizeInches");
    switch (kind) {
      case "ultrawide":
        return size ? `${size}″ ultrawide` : "ultrawide display";
      case "triple-monitor":
        return size ? `triple ${size}″ monitors` : "triple monitors";
      case "tv":
        return size ? `${size}″ TV` : undefined;
      default:
        return size ? `${size}″ monitor` : undefined;
    }
  }
  if (first(parts, "vr")) return "VR headset";
  return undefined;
}

function motionOrHapticsHighlight(parts: BuildPart[]): string | undefined {
  const motion = first(parts, "motion");
  if (motion) {
    const dof = spec<string | number>(motion, "dof");
    return dof ? `${dof}-DOF motion` : "motion system";
  }
  const haptic = first(parts, "haptics");
  if (haptic) {
    return spec<string>(haptic, "hapticType") === "bass-shaker"
      ? "bass shakers"
      : "tactile haptics";
  }
  return undefined;
}

const PLATFORM_TAGS: Record<Platform, string> = {
  pc: "PC",
  ps: "PS5",
  xbox: "Xbox",
};

export function buildCardMeta(
  parts: BuildPart[],
  opts: {
    /** First build photo, when the caller has one — wins over equipment. */
    photoUrl?: string | null;
    /** Resolved platform support; appended as a tag only if room remains. */
    platforms?: Platform[];
  } = {},
): { coverImage: string | null; highlights: string[] } {
  const highlights = [
    wheelbaseHighlight(parts),
    pedalsHighlight(parts),
    displayHighlight(parts),
    motionOrHapticsHighlight(parts),
  ].filter((h): h is string => Boolean(h));
  if (highlights.length < 4 && opts.platforms && opts.platforms.length > 0) {
    highlights.push(opts.platforms.map((p) => PLATFORM_TAGS[p]).join(" / "));
  }
  return {
    coverImage: opts.photoUrl ?? equipmentCover(parts),
    highlights: highlights.slice(0, 4),
  };
}
