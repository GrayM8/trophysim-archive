import type { Product } from "@/lib/db/schema";
import type { Platform, Verdict } from "./types";

/**
 * Compatibility rules engine. Logic lives here in code; the facts live in
 * product `specs` (keys defined in lib/configurator/specs.ts). Each rule
 * inspects the build and returns verdicts: incompatible (hard block),
 * warning (probably a mistake), or note (worth knowing).
 */

type BuildContext = {
  items: Product[];
  byCategory: Map<string, Product[]>;
};

function ctxOf(items: Product[]): BuildContext {
  const byCategory = new Map<string, Product[]>();
  for (const item of items) {
    const list = byCategory.get(item.categoryId) ?? [];
    list.push(item);
    byCategory.set(item.categoryId, list);
  }
  return { items, byCategory };
}

function one(ctx: BuildContext, categoryId: string): Product | undefined {
  return ctx.byCategory.get(categoryId)?.[0];
}

function spec<T>(p: Product | undefined, key: string): T | undefined {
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
  universal: "universal",
};

function ecoName(id: string | undefined) {
  return id ? (ECOSYSTEM_NAMES[id] ?? id) : "unknown";
}

type Rule = (ctx: BuildContext) => Verdict[];

/* ------------------------------------------------------------------ */
/* Rules                                                              */
/* ------------------------------------------------------------------ */

const wheelEcosystemMatch: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const wheel = one(ctx, "wheel");
  if (!base || !wheel) return [];
  const baseEco = spec<string>(base, "ecosystem");
  const wheelEco = spec<string>(wheel, "ecosystem");
  if (!baseEco || !wheelEco) return [];

  if (wheelEco === "universal") {
    if (baseEco !== "universal") {
      return [
        {
          level: "note",
          rule: "universal-wheel-hub",
          message: `${wheel.name} uses a universal bolt pattern — it needs a ${ecoName(baseEco)}-compatible hub or quick-release adapter to mount on ${base.name}.`,
          productIds: [wheel.id, base.id],
        },
      ];
    }
    return [];
  }

  if (baseEco !== wheelEco) {
    return [
      {
        level: "incompatible",
        rule: "ecosystem-match",
        message: `${wheel.name} is a ${ecoName(wheelEco)}-ecosystem wheel and won't attach to the ${base.name}.`,
        productIds: [wheel.id, base.id],
      },
    ];
  }
  return [];
};

/** Pedals/shifters/handbrakes that connect through a wheelbase need a matching one. */
const peripheralConnection: Rule = (ctx) => {
  const base = one(ctx, "wheelbase");
  const verdicts: Verdict[] = [];
  for (const categoryId of ["pedals", "shifter", "handbrake"]) {
    const item = one(ctx, categoryId);
    if (!item) continue;
    if (spec<string>(item, "connection") !== "base") continue;
    const itemEco = spec<string>(item, "ecosystem");
    if (!base) {
      verdicts.push({
        level: "warning",
        rule: "peripheral-needs-base",
        message: `${item.name} connects through a ${ecoName(itemEco)} wheelbase, not USB — it won't work standalone.`,
        productIds: [item.id],
      });
      continue;
    }
    const baseEco = spec<string>(base, "ecosystem");
    if (itemEco && baseEco && itemEco !== baseEco) {
      verdicts.push({
        level: "incompatible",
        rule: "peripheral-ecosystem",
        message: `${item.name} plugs into a ${ecoName(itemEco)} wheelbase and won't connect to the ${base.name}.`,
        productIds: [item.id, base.id],
      });
    }
  }
  return verdicts;
};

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

const displayVsCompute: Rule = (ctx) => {
  const display = one(ctx, "display");
  const compute = one(ctx, "compute");
  if (!display || !compute) return [];
  const kind = spec<string>(display, "kind");
  const computeKind = spec<string>(compute, "kind");
  const verdicts: Verdict[] = [];
  if (
    kind === "triple-monitor" &&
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
  if (kind === "vr" && computeKind !== "gaming-pc") {
    verdicts.push({
      level: "note",
      rule: "vr-on-console",
      message: `VR on consoles is title-specific (e.g. GT7 + PSVR2 on PS5) — most VR sim racing requires a PC.`,
      productIds: [display.id, compute.id],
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
export function resolvePlatforms(items: Product[]): Platform[] {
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
  wheelEcosystemMatch,
  peripheralConnection,
  consoleSupport,
  torqueVsRig,
  wheelbaseMounting,
  seatLogic,
  displayVsCompute,
];

const LEVEL_ORDER: Record<Verdict["level"], number> = {
  incompatible: 0,
  warning: 1,
  note: 2,
};

export function evaluateBuild(items: Product[]): {
  verdicts: Verdict[];
  platforms: Platform[];
} {
  const ctx = ctxOf(items);
  const verdicts = RULES.flatMap((rule) => rule(ctx)).sort(
    (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level],
  );
  return { verdicts, platforms: resolvePlatforms(items) };
}
