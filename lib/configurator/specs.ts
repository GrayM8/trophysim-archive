import type { SpecField } from "./types";

/**
 * Canonical category + spec-field definitions. Seeded into the `categories`
 * table (which the admin UI can then evolve), and referenced by the rules
 * engine — rule logic reads the spec KEYS defined here, so treat key renames
 * as breaking changes that require a rules update and a data migration.
 */

export const ECOSYSTEMS = [
  "fanatec",
  "moza",
  "simagic",
  "logitech",
  "thrustmaster",
  "asetek",
  "heusinkveld",
  "universal",
] as const;

export type CategoryDef = {
  id: string;
  name: string;
  singular: string;
  description: string;
  sortOrder: number;
  /** Counts toward a "complete" build in the builder UI. */
  required: boolean;
  /** Allows multiple items per build (e.g. accessories). */
  multi: boolean;
  specFields: SpecField[];
};

export const CATEGORY_DEFS: CategoryDef[] = [
  {
    id: "wheelbase",
    name: "Wheelbases",
    singular: "Wheelbase",
    description:
      "The motor that drives the wheel — direct drive, belt, or gear. The anchor of every build.",
    sortOrder: 1,
    required: true,
    multi: false,
    specFields: [
      { key: "driveType", label: "Drive type", type: "select", options: ["direct-drive", "belt", "gear"], required: true },
      { key: "torqueNm", label: "Peak torque", type: "number", unit: "Nm", required: true },
      { key: "ecosystem", label: "Wheel ecosystem", type: "select", options: [...ECOSYSTEMS], required: true, help: "Which brand's wheels attach to this base. 'universal' = standard 50.8/70mm hub." },
      { key: "qrType", label: "Quick release", type: "text", help: "e.g. QR2, Moza QR, D1 Spec" },
      { key: "mountPattern", label: "Mounting", type: "multiselect", options: ["front-mount", "top-mount", "side-mount"], help: "How the base bolts to a rig." },
      { key: "psReady", label: "PlayStation-licensed base", type: "boolean", help: "Base hardware certified for PS5 (wheel must also be licensed)." },
      { key: "xboxReady", label: "Xbox-capable base", type: "boolean", help: "Base works on Xbox without a licensed wheel." },
      { key: "includedWheel", label: "Wheel included", type: "boolean", help: "Ships with a wheel in the box (bundles like the GT DD Pro). Still swappable unless the wheel is integrated." },
      { key: "includedPedals", label: "Pedals included", type: "boolean", help: "Ships with a pedal set in the box." },
      { key: "integratedWheel", label: "Integrated wheel (not swappable)", type: "boolean", help: "The wheel is fixed to the base — separate wheels can't be mounted (e.g. G923, T248)." },
    ],
  },
  {
    id: "wheel",
    name: "Steering Wheels",
    singular: "Steering wheel",
    description:
      "Rims and wheels — round, GT, or formula. Ecosystem and console licensing live here.",
    sortOrder: 2,
    required: true,
    multi: false,
    specFields: [
      { key: "ecosystem", label: "Ecosystem", type: "select", options: [...ECOSYSTEMS], required: true, help: "'universal' = standard 50.8/70mm bolt pattern, needs a compatible hub." },
      { key: "shape", label: "Shape", type: "select", options: ["round", "d-shape", "gt", "formula"] },
      { key: "diameterMm", label: "Diameter", type: "number", unit: "mm" },
      { key: "psLicensed", label: "PlayStation-licensed wheel", type: "boolean" },
      { key: "xboxLicensed", label: "Xbox-licensed wheel", type: "boolean", help: "On Fanatec, Xbox support comes from the wheel, not the base." },
      { key: "displayIncluded", label: "Built-in display", type: "boolean" },
    ],
  },
  {
    id: "pedals",
    name: "Pedals",
    singular: "Pedal set",
    description:
      "Two- and three-pedal sets, from entry-level to load-cell and hydraulic.",
    sortOrder: 3,
    required: true,
    multi: false,
    specFields: [
      { key: "connection", label: "Connection", type: "select", options: ["usb", "base"], required: true, help: "'base' pedals plug into a same-brand wheelbase, not the PC." },
      { key: "ecosystem", label: "Ecosystem", type: "select", options: [...ECOSYSTEMS], help: "Only matters when connection is 'base'." },
      { key: "pedalCount", label: "Pedals", type: "select", options: ["2", "3"] },
      { key: "loadCell", label: "Load-cell brake", type: "boolean" },
      { key: "mountStyle", label: "Mounting", type: "multiselect", options: ["baseplate", "front-mount", "heel-rest"] },
    ],
  },
  {
    id: "pedal-addon",
    name: "Pedal Add-ons",
    singular: "Pedal add-on",
    description:
      "Dampers, brake performance kits, and haptic upgrades for your pedal set.",
    sortOrder: 4,
    required: false,
    multi: true,
    specFields: [
      { key: "addonType", label: "Type", type: "select", options: ["damper", "brake-performance-kit", "haptic-kit", "baseplate", "heel-rest"], required: true },
      { key: "forEcosystem", label: "For pedal brand", type: "select", options: [...ECOSYSTEMS], required: true, help: "Which brand's pedals this add-on fits. 'universal' fits any." },
    ],
  },
  {
    id: "cockpit",
    name: "Cockpits & Rigs",
    singular: "Cockpit",
    description:
      "Aluminum profile rigs, tube-frame cockpits, and stands — the chassis everything mounts to.",
    sortOrder: 5,
    required: true,
    multi: false,
    specFields: [
      { key: "construction", label: "Construction", type: "select", options: ["aluminum-profile", "tube-frame", "stand", "desk-mount"], required: true },
      { key: "torqueRatingNm", label: "Torque rating", type: "number", unit: "Nm", help: "Max wheelbase torque the rig comfortably handles without flex." },
      { key: "wheelbaseMount", label: "Wheelbase mounting", type: "multiselect", options: ["front-mount", "top-mount", "side-mount"] },
      { key: "seatIncluded", label: "Seat included", type: "boolean" },
      { key: "monitorMountIncluded", label: "Monitor mount included", type: "boolean" },
    ],
  },
  {
    id: "seat",
    name: "Seats",
    singular: "Seat",
    description: "GT and formula seats for rigs that don't include one.",
    sortOrder: 6,
    required: false,
    multi: false,
    specFields: [
      { key: "style", label: "Style", type: "select", options: ["gt", "formula", "hybrid", "office"] },
      { key: "sideMountCompatible", label: "Side-mount compatible", type: "boolean" },
      { key: "recline", label: "Reclinable", type: "boolean" },
    ],
  },
  {
    id: "display",
    name: "Displays",
    singular: "Display",
    description: "Monitors, triples, ultrawides, and TVs.",
    sortOrder: 7,
    required: false,
    multi: false,
    specFields: [
      { key: "kind", label: "Kind", type: "select", options: ["single-monitor", "triple-monitor", "ultrawide", "tv"], required: true },
      { key: "sizeInches", label: "Size", type: "number", unit: '"' },
      { key: "resolution", label: "Resolution", type: "text", help: "e.g. 3840×2160, 3×2560×1440" },
      { key: "refreshHz", label: "Refresh rate", type: "number", unit: "Hz" },
    ],
  },
  {
    id: "monitor-mount",
    name: "Monitor Mounts",
    singular: "Monitor mount",
    description:
      "Freestanding and rig-integrated stands for singles, triples, and TVs.",
    sortOrder: 8,
    required: false,
    multi: false,
    specFields: [
      { key: "mountType", label: "Type", type: "select", options: ["freestanding", "integrated", "wall"], required: true },
      // Real stands come in 1/2/3/4 — the original ["1","3"] forced 2- and
      // 4-screen mounts to be left blank (or worse, rounded to "3", which
      // publishes a false capacity AND silences the triple-fit warning).
      { key: "maxScreens", label: "Screens supported", type: "select", options: ["1", "2", "3", "4"] },
      { key: "maxSizeInches", label: "Max screen size", type: "number", unit: '"' },
      { key: "vesa", label: "VESA", type: "text", help: "e.g. up to 600×400" },
    ],
  },
  {
    id: "vr",
    name: "VR Headsets",
    singular: "VR headset",
    description: "Headsets for full-immersion sim racing.",
    sortOrder: 9,
    required: false,
    multi: false,
    specFields: [
      { key: "resolutionPerEye", label: "Resolution (per eye)", type: "text", help: "e.g. 2064×2208" },
      { key: "refreshHz", label: "Refresh rate", type: "number", unit: "Hz" },
      { key: "fovDegrees", label: "Horizontal FOV", type: "number", unit: "°" },
      { key: "tracking", label: "Tracking", type: "select", options: ["inside-out", "base-station"] },
      { key: "connection", label: "Connection", type: "select", options: ["displayport", "usb-c", "wireless"] },
    ],
  },
  {
    id: "shifter",
    name: "Shifters",
    singular: "Shifter",
    description: "H-pattern and sequential shifters.",
    sortOrder: 10,
    required: false,
    multi: false,
    specFields: [
      { key: "connection", label: "Connection", type: "select", options: ["usb", "base"], required: true },
      { key: "ecosystem", label: "Ecosystem", type: "select", options: [...ECOSYSTEMS], help: "Only matters when connection is 'base'." },
      { key: "pattern", label: "Pattern", type: "select", options: ["h-pattern", "sequential", "both"] },
    ],
  },
  {
    id: "handbrake",
    name: "Handbrakes",
    singular: "Handbrake",
    description: "For drift and rally builds.",
    sortOrder: 11,
    required: false,
    multi: false,
    specFields: [
      { key: "connection", label: "Connection", type: "select", options: ["usb", "base"], required: true },
      { key: "ecosystem", label: "Ecosystem", type: "select", options: [...ECOSYSTEMS], help: "Only matters when connection is 'base'." },
      { key: "loadCell", label: "Load cell", type: "boolean" },
    ],
  },
  {
    id: "button-box",
    name: "Button Boxes",
    singular: "Button box",
    description:
      "Auxiliary controls — buttons, rotaries, and toggles for pit strategy and car settings.",
    sortOrder: 12,
    required: false,
    multi: true,
    specFields: [
      { key: "connection", label: "Connection", type: "select", options: ["usb", "wireless"], required: true },
      { key: "inputs", label: "Inputs", type: "number", help: "Total buttons, encoders, and switches." },
      { key: "hasDisplay", label: "Built-in display", type: "boolean" },
      { key: "mount", label: "Mounting", type: "select", options: ["chassis-mount", "desk", "wheel-mount", "handheld"] },
    ],
  },
  {
    id: "haptics",
    name: "Haptics",
    singular: "Haptic unit",
    description:
      "Bass shakers and tactile transducers — feel curbs, gear shifts, and road texture.",
    sortOrder: 13,
    required: false,
    multi: true,
    specFields: [
      { key: "hapticType", label: "Type", type: "select", options: ["bass-shaker", "tactile-transducer", "tactile-kit"], required: true },
      { key: "units", label: "Transducers included", type: "number" },
      { key: "powerW", label: "Power handling", type: "number", unit: "W" },
      { key: "ampIncluded", label: "Amplifier included", type: "boolean", help: "Bass shakers need an amp — flag it so the build warns when one is missing." },
      { key: "mountLocation", label: "Mounts to", type: "multiselect", options: ["seat", "pedal-plate", "chassis", "shifter-mount"] },
    ],
  },
  {
    id: "motion",
    name: "Motion Systems",
    singular: "Motion system",
    description:
      "Actuator platforms, seat movers, and traction-loss systems — the deepest immersion upgrade there is.",
    sortOrder: 14,
    required: false,
    multi: false,
    specFields: [
      { key: "motionType", label: "Type", type: "select", options: ["actuator-platform", "seat-mover", "traction-loss", "integrated-cockpit"], required: true },
      { key: "dof", label: "Degrees of freedom", type: "select", options: ["2", "3", "4", "6"] },
      { key: "actuators", label: "Actuators", type: "number" },
      { key: "travelMm", label: "Actuator travel", type: "number", unit: "mm" },
      { key: "payloadKg", label: "Max payload", type: "number", unit: "kg" },
    ],
  },
  {
    id: "compute",
    name: "PCs & Consoles",
    singular: "Computer / console",
    description: "Gaming PCs specced for sim titles, plus consoles.",
    sortOrder: 15,
    required: false,
    multi: false,
    specFields: [
      { key: "kind", label: "Kind", type: "select", options: ["gaming-pc", "ps5", "xbox-series-x"], required: true },
      { key: "cpu", label: "CPU", type: "text" },
      { key: "gpu", label: "GPU", type: "text" },
      { key: "ramGb", label: "RAM", type: "number", unit: "GB" },
      { key: "tripleReady", label: "Triple-screen ready", type: "boolean", help: "GPU comfortably drives triple 1440p in modern sims." },
    ],
  },
  {
    id: "adapter",
    name: "Adapters & Hubs",
    singular: "Adapter",
    description:
      "Quick-release adapters, wheel hubs, and USB converters that bridge brand ecosystems.",
    sortOrder: 16,
    required: false,
    multi: true,
    specFields: [
      { key: "adapterType", label: "Type", type: "select", options: ["quick-release", "wheel-hub", "usb-conversion"], required: true, help: "quick-release/wheel-hub: mounts one brand's wheel on another's base. usb-conversion: runs base-connected pedals or shifters over USB." },
      { key: "fromEcosystem", label: "Device side", type: "select", options: [...ECOSYSTEMS], required: true, help: "The brand of the wheel/pedals/shifter this adapter accepts." },
      { key: "toEcosystem", label: "Base side", type: "select", options: [...ECOSYSTEMS], help: "For QR/hub adapters: the wheelbase brand it mounts to. Leave empty for USB conversions." },
    ],
  },
  {
    id: "accessory",
    name: "Accessories",
    singular: "Accessory",
    description:
      "Wind kits, keyboard trays, casters, cable management, and everything else.",
    sortOrder: 17,
    required: false,
    multi: true,
    specFields: [
      { key: "accessoryType", label: "Type", type: "select", options: ["wind-kit", "keyboard-tray", "caster-wheels", "cable-management", "other"], required: true },
      { key: "connection", label: "Connection", type: "select", options: ["usb", "power", "none"] },
    ],
  },
];
