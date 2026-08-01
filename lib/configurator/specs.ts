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
    id: "cockpit",
    name: "Cockpits & Rigs",
    singular: "Cockpit",
    description:
      "Aluminum profile rigs, tube-frame cockpits, and stands — the chassis everything mounts to.",
    sortOrder: 4,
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
    sortOrder: 5,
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
    name: "Displays & VR",
    singular: "Display",
    description: "Monitors, triples, ultrawides, TVs, and VR headsets.",
    sortOrder: 6,
    required: false,
    multi: false,
    specFields: [
      { key: "kind", label: "Kind", type: "select", options: ["single-monitor", "triple-monitor", "ultrawide", "tv", "vr"], required: true },
      { key: "sizeInches", label: "Size", type: "number", unit: '"' },
      { key: "resolution", label: "Resolution", type: "text", help: "e.g. 3840×2160, 3×2560×1440" },
      { key: "refreshHz", label: "Refresh rate", type: "number", unit: "Hz" },
    ],
  },
  {
    id: "shifter",
    name: "Shifters",
    singular: "Shifter",
    description: "H-pattern and sequential shifters.",
    sortOrder: 7,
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
    sortOrder: 8,
    required: false,
    multi: false,
    specFields: [
      { key: "connection", label: "Connection", type: "select", options: ["usb", "base"], required: true },
      { key: "ecosystem", label: "Ecosystem", type: "select", options: [...ECOSYSTEMS], help: "Only matters when connection is 'base'." },
      { key: "loadCell", label: "Load cell", type: "boolean" },
    ],
  },
  {
    id: "compute",
    name: "PCs & Consoles",
    singular: "Computer / console",
    description: "Gaming PCs specced for sim titles, plus consoles.",
    sortOrder: 9,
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
    id: "accessory",
    name: "Accessories",
    singular: "Accessory",
    description:
      "Button boxes, bass shakers, wind kits, monitor mounts, keyboard trays, and everything else.",
    sortOrder: 10,
    required: false,
    multi: true,
    specFields: [
      { key: "accessoryType", label: "Type", type: "select", options: ["button-box", "bass-shaker", "wind-kit", "monitor-mount", "keyboard-tray", "caster-wheels", "cable-management", "other"], required: true },
      { key: "connection", label: "Connection", type: "select", options: ["usb", "power", "none"] },
    ],
  },
];
