import type { Product } from "@/lib/db/schema";

/**
 * The structural subset of Product the rules engine actually reads. Typed
 * this narrowly so pages can ship slim catalog rows over the client
 * boundary (the compat filter serializes the whole catalog into every
 * category page) — full DB rows satisfy it too.
 */
export type RulesProduct = Pick<
  Product,
  "id" | "name" | "slug" | "categoryId" | "specs"
>;
import type { Platform, Verdict } from "./types";

/**
 * Compatibility rules engine. Logic lives here in code; the facts live in
 * product `specs` (keys defined in lib/configurator/specs.ts). Each rule
 * inspects the build and returns verdicts: incompatible (hard block),
 * warning (probably a mistake), or note (worth knowing).
 *
 * Adapter awareness: cross-ecosystem pairings resolve through `adapter`
 * category products — an adapter IN the build downgrades the conflict to a
 * note; one merely available in the catalog softens it to a warning with a
 * suggestion; none at all stays incompatible.
 */

type BuildContext = {
  items: RulesProduct[];
  byCategory: Map<string, RulesProduct[]>;
  /** Full active catalog, when the caller has it — enables "adapter exists" hints. */
  catalog?: RulesProduct[];
};

function ctxOf(items: RulesProduct[], catalog?: RulesProduct[]): BuildContext {
  const byCategory = new Map<string, RulesProduct[]>();
  for (const item of items) {
    const list = byCategory.get(item.categoryId) ?? [];
    list.push(item);
    byCategory.set(item.categoryId, list);
  }
  return { items, byCategory, catalog };
}

function one(ctx: BuildContext, categoryId: string): RulesProduct | undefined {
  return ctx.byCategory.get(categoryId)?.[0];
}

function all(ctx: BuildContext, categoryId: string): RulesProduct[] {
  return ctx.byCategory.get(categoryId) ?? [];
}

function spec<T>(p: RulesProduct | undefined, key: string): T | undefined {
  if (!p) return undefined;
  const v = p.specs?.[key];
  return v === null || v === undefined ? undefined : (v as T);
}

const ECOSYSTEM_NAMES: Record<string, string> = {
  fanatec: "Fanatec",
  moza: "MOZA",
  simagic: "Simagic",
  logitech: "Logitech",
  thrustmaster: "Thrustmaster",
  asetek: "Asetek",
  heusinkveld: "Heusinkveld",
  universal: "universal",
};

function ecoName(id: string | undefined) {
  return id ? (ECOSYSTEM_NAMES[id] ?? id) : "unknown";
}

/* ------------------------------------------------------------------ */
/* Adapter matching                                                   */
/* ------------------------------------------------------------------ */

function isQrAdapter(p: RulesProduct): boolean {
  const t = spec<string>(p, "adapterType");
  return t === "quick-release" || t === "wheel-hub";
}

/** QR/hub adapter that mounts `wheelEco` hardware on a `baseEco` base. */
function matchesQr(p: RulesProduct, wheelEco: string, baseEco: string): boolean {
  return (
    isQrAdapter(p) &&
    spec<string>(p, "fromEcosystem") === wheelEco &&
    spec<string>(p, "toEcosystem") === baseEco
  );
}

/** USB conversion adapter for a base-connected peripheral of `itemEco`. */
function matchesUsbConversion(p: RulesProduct, itemEco: string): boolean {
  return (
    spec<string>(p, "adapterType") === "usb-conversion" &&
    (spec<string>(p, "fromEcosystem") === itemEco ||
      spec<string>(p, "fromEcosystem") === "universal")
  );
}

function findAdapter(
  pool: RulesProduct[] | undefined,
  match: (p: RulesProduct) => boolean,
): RulesProduct | undefined {
  return pool?.find((p) => p.categoryId === "adapter" && match(p));
}

/** Suggestion payload so renderers can link the adapter's name in the message. */
function suggest(p: RulesProduct): Verdict["suggestion"] {
  return { name: p.name, categoryId: p.categoryId, slug: p.slug };
}

type Rule = (ctx: BuildContext) => Verdict[];

/* ------------------------------------------------------------------ */
/* Wheel ↔ base                                                       */
/* ------------------------------------------------------------------ */

const wheelEcosystemMatch: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const wheel = one(ctx, "wheel");
  if (!base || !wheel) return [];
  const baseEco = spec<string>(base, "ecosystem");
  const wheelEco = spec<string>(wheel, "ecosystem");
  if (!baseEco || !wheelEco) return [];

  if (wheelEco === "universal") {
    if (baseEco === "universal") return [];
    const hubInBuild = findAdapter(all(ctx, "adapter"), (p) =>
      matchesQr(p, "universal", baseEco),
    );
    if (hubInBuild) {
      return [
        {
          level: "note",
          rule: "universal-wheel-hub",
          message: `${wheel.name} mounts on ${base.name} via ${hubInBuild.name}.`,
          productIds: [wheel.id, base.id, hubInBuild.id],
          suggestion: suggest(hubInBuild),
        },
      ];
    }
    const hubAvailable = findAdapter(ctx.catalog, (p) =>
      matchesQr(p, "universal", baseEco),
    );
    return [
      {
        level: "note",
        rule: "universal-wheel-hub",
        message: hubAvailable
          ? `${wheel.name} uses a universal bolt pattern — add ${hubAvailable.name} (Adapters & Hubs) to mount it on ${base.name}.`
          : `${wheel.name} uses a universal bolt pattern — it needs a ${ecoName(baseEco)}-compatible hub to mount on ${base.name}.`,
        productIds: [wheel.id, base.id],
        ...(hubAvailable ? { suggestion: suggest(hubAvailable) } : {}),
      },
    ];
  }

  if (baseEco === wheelEco) return [];

  const adapterInBuild = findAdapter(all(ctx, "adapter"), (p) =>
    matchesQr(p, wheelEco, baseEco),
  );
  if (adapterInBuild) {
    return [
      {
        level: "note",
        rule: "ecosystem-match",
        message: `${wheel.name} connects to ${base.name} via ${adapterInBuild.name}.`,
        productIds: [wheel.id, base.id, adapterInBuild.id],
        suggestion: suggest(adapterInBuild),
      },
    ];
  }

  const adapterAvailable = findAdapter(ctx.catalog, (p) =>
    matchesQr(p, wheelEco, baseEco),
  );
  if (adapterAvailable) {
    return [
      {
        level: "warning",
        rule: "ecosystem-match",
        message: `${wheel.name} (${ecoName(wheelEco)}) doesn't natively attach to ${base.name} — add ${adapterAvailable.name} (Adapters & Hubs) to make them work together.`,
        productIds: [wheel.id, base.id],
        suggestion: suggest(adapterAvailable),
      },
    ];
  }

  return [
    {
      level: "incompatible",
      rule: "ecosystem-match",
      message: `${wheel.name} is a ${ecoName(wheelEco)}-ecosystem wheel and won't attach to the ${base.name} — no adapter available.`,
      productIds: [wheel.id, base.id],
    },
  ];
};

/** Fixed-wheel bases (G923, T248 style) can't take a separate wheel at all. */
const integratedWheelRule: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const wheel = one(ctx, "wheel");
  if (!base || !wheel) return [];
  if (spec<boolean>(base, "integratedWheel") !== true) return [];
  return [
    {
      level: "incompatible",
      rule: "integrated-wheel",
      message: `${base.name}'s wheel is built in and can't be swapped — ${wheel.name} can't be mounted on it.`,
      productIds: [base.id, wheel.id],
    },
  ];
};

/** Bundles: adding a separate wheel/pedals next to a bundle is fine, just worth knowing. */
const bundledComponents: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  if (!base) return [];
  const verdicts: Verdict[] = [];
  const wheel = one(ctx, "wheel");
  const pedals = one(ctx, "pedals");
  if (
    wheel &&
    spec<boolean>(base, "includedWheel") === true &&
    spec<boolean>(base, "integratedWheel") !== true
  ) {
    verdicts.push({
      level: "note",
      rule: "wheel-bundled",
      message: `${base.name} already ships with a wheel — ${wheel.name} is an upgrade, not a requirement.`,
      productIds: [base.id, wheel.id],
    });
  }
  if (pedals && spec<boolean>(base, "includedPedals") === true) {
    verdicts.push({
      level: "note",
      rule: "pedals-bundled",
      message: `${base.name} already ships with pedals — ${pedals.name} is an upgrade, not a requirement.`,
      productIds: [base.id, pedals.id],
    });
  }
  return verdicts;
};

/* ------------------------------------------------------------------ */
/* Base-connected peripherals                                         */
/* ------------------------------------------------------------------ */

const peripheralConnection: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const verdicts: Verdict[] = [];
  for (const categoryId of ["pedals", "shifter", "handbrake"]) {
    const item = one(ctx, categoryId);
    if (!item) continue;
    if (spec<string>(item, "connection") !== "base") continue;
    const itemEco = spec<string>(item, "ecosystem");
    const baseEco = spec<string>(base, "ecosystem");
    const mismatched = Boolean(itemEco && baseEco && itemEco !== baseEco);
    if (base && !mismatched) continue;

    const usbInBuild = itemEco
      ? findAdapter(all(ctx, "adapter"), (p) => matchesUsbConversion(p, itemEco))
      : undefined;
    if (usbInBuild) {
      verdicts.push({
        level: "note",
        rule: "peripheral-ecosystem",
        message: `${item.name} runs over USB via ${usbInBuild.name}.`,
        productIds: [item.id, usbInBuild.id],
        suggestion: suggest(usbInBuild),
      });
      continue;
    }

    const usbAvailable = itemEco
      ? findAdapter(ctx.catalog, (p) => matchesUsbConversion(p, itemEco))
      : undefined;

    if (!base) {
      verdicts.push({
        level: "warning",
        rule: "peripheral-needs-base",
        message: usbAvailable
          ? `${item.name} connects through a ${ecoName(itemEco)} wheelbase — or add ${usbAvailable.name} (Adapters & Hubs) to run it over USB.`
          : `${item.name} connects through a ${ecoName(itemEco)} wheelbase, not USB — it won't work standalone.`,
        productIds: [item.id],
        ...(usbAvailable ? { suggestion: suggest(usbAvailable) } : {}),
      });
      continue;
    }

    verdicts.push(
      usbAvailable
        ? {
            level: "warning",
            rule: "peripheral-ecosystem",
            message: `${item.name} plugs into a ${ecoName(itemEco)} wheelbase, not the ${base.name} — add ${usbAvailable.name} (Adapters & Hubs) to run it over USB instead.`,
            productIds: [item.id, base.id],
            suggestion: suggest(usbAvailable),
          }
        : {
            level: "incompatible",
            rule: "peripheral-ecosystem",
            message: `${item.name} plugs into a ${ecoName(itemEco)} wheelbase and won't connect to the ${base.name} — no adapter available.`,
            productIds: [item.id, base.id],
          },
    );
  }
  return verdicts;
};

/* ------------------------------------------------------------------ */
/* Pedal add-ons                                                      */
/* ------------------------------------------------------------------ */

const pedalAddonMatch: Rule = (ctx) => {
  const pedals = one(ctx, "pedals");
  const verdicts: Verdict[] = [];
  for (const addon of all(ctx, "pedal-addon")) {
    const forEco = spec<string>(addon, "forEcosystem");
    if (!forEco || forEco === "universal") continue;
    if (!pedals) {
      verdicts.push({
        level: "note",
        rule: "pedal-addon-orphan",
        message: `${addon.name} fits ${ecoName(forEco)} pedals — add a pedal set to pair it with.`,
        productIds: [addon.id],
      });
      continue;
    }
    const pedalsEco = spec<string>(pedals, "ecosystem");
    if (pedalsEco && pedalsEco !== forEco) {
      verdicts.push({
        level: "incompatible",
        rule: "pedal-addon-ecosystem",
        message: `${addon.name} fits ${ecoName(forEco)} pedals and won't fit ${pedals.name}.`,
        productIds: [addon.id, pedals.id],
      });
    }
  }
  return verdicts;
};

/* ------------------------------------------------------------------ */
/* Rig strength + mounting                                            */
/* ------------------------------------------------------------------ */

const torqueVsRig: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const cockpit = one(ctx, "cockpit");
  if (!base || !cockpit) return [];
  const torque = spec<number>(base, "torqueNm");
  if (!torque) return [];

  const rating = spec<number>(cockpit, "torqueRatingNm");
  if (rating !== undefined && torque > rating) {
    return [
      {
        level: "warning",
        rule: "torque-vs-rig",
        message: `${base.name} peaks at ${torque} Nm but ${cockpit.name} is rated for ~${rating} Nm — expect flex under hard force feedback.`,
        productIds: [base.id, cockpit.id],
      },
    ];
  }
  const construction = spec<string>(cockpit, "construction");
  if (
    rating === undefined &&
    (construction === "stand" || construction === "desk-mount") &&
    torque >= 15
  ) {
    return [
      {
        level: "warning",
        rule: "torque-vs-rig",
        message: `${torque} Nm of direct drive on a ${construction === "stand" ? "wheel stand" : "desk mount"} will flex noticeably — a rigid cockpit is strongly recommended.`,
        productIds: [base.id, cockpit.id],
      },
    ];
  }
  return [];
};

const wheelbaseMounting: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const cockpit = one(ctx, "cockpit");
  if (!base || !cockpit) return [];
  const basePatterns = spec<string[]>(base, "mountPattern");
  const rigPatterns = spec<string[]>(cockpit, "wheelbaseMount");
  if (!basePatterns?.length || !rigPatterns?.length) return [];
  if (!basePatterns.some((p) => rigPatterns.includes(p))) {
    return [
      {
        level: "warning",
        rule: "wheelbase-mounting",
        message: `${cockpit.name} supports ${rigPatterns.join("/")} wheelbase mounting but ${base.name} mounts ${basePatterns.join("/")} — adapter brackets may be required.`,
        productIds: [base.id, cockpit.id],
      },
    ];
  }
  return [];
};

const seatLogic: Rule = (ctx) => {
  const cockpit = one(ctx, "cockpit");
  const seat = one(ctx, "seat");
  if (!cockpit) return [];
  const included = spec<boolean>(cockpit, "seatIncluded");
  if (included === true && seat) {
    return [
      {
        level: "note",
        rule: "seat-redundant",
        message: `${cockpit.name} already includes a seat — ${seat.name} is optional.`,
        productIds: [cockpit.id, seat.id],
      },
    ];
  }
  if (included === false && !seat) {
    return [
      {
        level: "note",
        rule: "seat-missing",
        message: `${cockpit.name} doesn't include a seat — add one to complete the build.`,
        productIds: [cockpit.id],
      },
    ];
  }
  return [];
};

/* ------------------------------------------------------------------ */
/* Motion                                                             */
/* ------------------------------------------------------------------ */

const motionVsRig: Rule = (ctx) => {
  const motion = one(ctx, "motion");
  if (!motion) return [];
  const cockpit = one(ctx, "cockpit");
  const motionType = spec<string>(motion, "motionType");
  if (motionType === "integrated-cockpit") return [];

  if (!cockpit) {
    return [
      {
        level: "note",
        rule: "motion-needs-rig",
        message: `${motion.name} mounts to a rigid cockpit — add one to the build.`,
        productIds: [motion.id],
      },
    ];
  }
  const construction = spec<string>(cockpit, "construction");
  if (construction === "stand" || construction === "desk-mount") {
    return [
      {
        level: "incompatible",
        rule: "motion-vs-rig",
        message: `${motion.name} can't mount to a ${construction === "stand" ? "wheel stand" : "desk mount"} — motion systems need a rigid aluminum-profile or tube-frame cockpit.`,
        productIds: [motion.id, cockpit.id],
      },
    ];
  }
  if (construction === "tube-frame" && motionType === "actuator-platform") {
    return [
      {
        level: "warning",
        rule: "motion-vs-rig",
        message: `Actuator platforms pair best with aluminum-profile rigs — check that ${cockpit.name} has compatible mounting points for ${motion.name}.`,
        productIds: [motion.id, cockpit.id],
      },
    ];
  }
  return [];
};

/* ------------------------------------------------------------------ */
/* Displays, mounts, haptics                                          */
/* ------------------------------------------------------------------ */

const monitorMountCheck: Rule = (ctx) => {
  const display = one(ctx, "display");
  const mount = one(ctx, "monitor-mount");
  const cockpit = one(ctx, "cockpit");
  if (!display) return [];
  const kind = spec<string>(display, "kind");
  if (kind !== "triple-monitor") return [];

  if (mount) {
    // Compare numerically: an equality check against "1" silently passed
    // every 2-screen stand, which is exactly the case a triple build needs
    // warning about.
    const capacity = Number(spec<string>(mount, "maxScreens"));
    if (Number.isFinite(capacity) && capacity < 3) {
      return [
        {
          level: "warning",
          rule: "monitor-mount-capacity",
          message: `${mount.name} holds ${capacity === 1 ? "a single screen" : `${capacity} screens`} but ${display.name} is a triple setup — you'll need a mount rated for three.`,
          productIds: [mount.id, display.id],
        },
      ];
    }
    return [];
  }
  if (spec<boolean>(cockpit, "monitorMountIncluded")) return [];
  return [
    {
      level: "note",
      rule: "monitor-mount-missing",
      message: `Triple screens need a stand — add a triple monitor mount to hold ${display.name}.`,
      productIds: [display.id],
    },
  ];
};

const hapticsAmp: Rule = (ctx) => {
  const verdicts: Verdict[] = [];
  for (const haptic of all(ctx, "haptics")) {
    if (
      spec<string>(haptic, "hapticType") === "bass-shaker" &&
      spec<boolean>(haptic, "ampIncluded") === false
    ) {
      verdicts.push({
        level: "note",
        rule: "haptics-amp",
        message: `${haptic.name} needs an external amplifier to drive it.`,
        productIds: [haptic.id],
      });
    }
  }
  return verdicts;
};

const displayVsCompute: Rule = (ctx) => {
  const display = one(ctx, "display");
  const vr = one(ctx, "vr");
  const compute = one(ctx, "compute");
  const verdicts: Verdict[] = [];
  const computeKind = spec<string>(compute, "kind");

  if (
    display &&
    compute &&
    spec<string>(display, "kind") === "triple-monitor" &&
    computeKind === "gaming-pc" &&
    spec<boolean>(compute, "tripleReady") === false
  ) {
    verdicts.push({
      level: "warning",
      rule: "triple-gpu",
      message: `${compute.name} isn't specced for triple screens — expect low frame rates driving three displays.`,
      productIds: [display.id, compute.id],
    });
  }
  if (vr && compute && computeKind !== "gaming-pc") {
    verdicts.push({
      level: "note",
      rule: "vr-on-console",
      message: `VR on consoles is title-specific (e.g. GT7 + PSVR2 on PS5) — ${vr.name} generally needs a PC.`,
      productIds: [vr.id, compute.id],
    });
  }
  return verdicts;
};

/* ------------------------------------------------------------------ */
/* Platform resolution                                                */
/* ------------------------------------------------------------------ */

/**
 * A build's console support comes from the wheelbase + wheel pair:
 * PlayStation needs a PS-ready base AND a PS-licensed wheel; Xbox needs an
 * Xbox-capable base OR an Xbox-licensed wheel (the Fanatec model). PC is
 * assumed for all wheel hardware.
 */
export function resolvePlatforms(items: RulesProduct[]): Platform[] {
  const ctx = ctxOf(items);
  const base = one(ctx, "wheelbase");
  const wheel = one(ctx, "wheel");
  const platforms: Platform[] = ["pc"];
  if (base && wheel) {
    if (spec<boolean>(base, "psReady") && spec<boolean>(wheel, "psLicensed")) {
      platforms.push("ps");
    }
    if (spec<boolean>(base, "xboxReady") || spec<boolean>(wheel, "xboxLicensed")) {
      platforms.push("xbox");
    }
  } else if (base) {
    if (spec<boolean>(base, "psReady")) platforms.push("ps");
    if (spec<boolean>(base, "xboxReady")) platforms.push("xbox");
  }
  return platforms;
}

const consoleSupport: Rule = (ctx) => {
  const compute = one(ctx, "compute");
  const base = one(ctx, "wheelbase");
  const wheel = one(ctx, "wheel");
  if (!compute || !base) return [];
  const computeKind = spec<string>(compute, "kind");
  if (computeKind !== "ps5" && computeKind !== "xbox-series-x") return [];

  const platforms = resolvePlatforms(ctx.items);
  const needed: Platform = computeKind === "ps5" ? "ps" : "xbox";
  if (!platforms.includes(needed)) {
    const pair = wheel ? `${base.name} + ${wheel.name}` : base.name;
    return [
      {
        level: "incompatible",
        rule: "console-support",
        message: `${pair} won't work on ${computeKind === "ps5" ? "PlayStation 5" : "Xbox Series X"} — check console licensing on both the base and the wheel.`,
        productIds: [compute.id, base.id, ...(wheel ? [wheel.id] : [])],
      },
    ];
  }
  return [];
};

/* ------------------------------------------------------------------ */
/* Entry point                                                        */
/* ------------------------------------------------------------------ */

const RULES: Rule[] = [
  integratedWheelRule,
  bundledComponents,
  wheelEcosystemMatch,
  peripheralConnection,
  pedalAddonMatch,
  consoleSupport,
  torqueVsRig,
  wheelbaseMounting,
  motionVsRig,
  monitorMountCheck,
  hapticsAmp,
  seatLogic,
  displayVsCompute,
];

const LEVEL_ORDER: Record<Verdict["level"], number> = {
  incompatible: 0,
  warning: 1,
  note: 2,
};

export function evaluateBuild(
  items: RulesProduct[],
  catalog?: RulesProduct[],
): {
  verdicts: Verdict[];
  platforms: Platform[];
} {
  const ctx = ctxOf(items, catalog);
  const verdicts = RULES.flatMap((rule) => rule(ctx)).sort(
    (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level],
  );
  return { verdicts, platforms: resolvePlatforms(items) };
}
