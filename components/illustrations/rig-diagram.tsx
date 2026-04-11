"use client";

import { motion } from "framer-motion";

/**
 * Isometric wireframe of a Trak Racer TR8 Pro V2-style sim cockpit.
 *
 * Geometry is built in real-world 3D coordinates (1 unit = 100mm), then
 * projected through a true 30°/30° iso transform. The proportions are
 * derived from Trak Racer's published TR8 dimension sheet:
 *   - frame length 1270mm
 *   - frame width 600mm
 *   - seat back tilted 29° from vertical
 *   - wheelbase mounted 42° from horizontal
 *   - pedal plate tilted 20° from vertical
 *
 * Animation: edges draw in by category (frame → seat → wheelbase → pedals
 * → monitor → wheel) so the rig appears to assemble itself like a CAD
 * walkthrough. Strokes use currentColor — caller controls hue/intensity
 * via Tailwind text-* classes.
 */

type P3 = readonly [number, number, number];
type Edge = readonly [P3, P3];

// ─── Math primitives ────────────────────────────────────────────────────────

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = Math.sin(Math.PI / 6);

const iso = ([x, y, z]: P3): readonly [number, number] => [
  (x - y) * COS30,
  (x + y) * SIN30 - z,
];

const cross = (a: P3, b: P3): P3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Sample points around a circle in an arbitrary 3D plane. */
function circle3D(
  center: P3,
  radius: number,
  basis1: P3,
  basis2: P3,
  segments = 48,
): P3[] {
  return Array.from({ length: segments }, (_, i) => {
    const t = (i / segments) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    return [
      center[0] + radius * (c * basis1[0] + s * basis2[0]),
      center[1] + radius * (c * basis1[1] + s * basis2[1]),
      center[2] + radius * (c * basis1[2] + s * basis2[2]),
    ];
  });
}

/** Quadratic bezier sampler — returns segments+1 points along the curve. */
function bezierQuad(p0: P3, p1: P3, p2: P3, segments = 16): P3[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const u = 1 - t;
    return [
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
      u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
    ];
  });
}

/** Convert a polyline of 3D points into consecutive edges. */
function pointsToEdges(points: P3[], close = false): Edge[] {
  const out: Edge[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    out.push([points[i], points[i + 1]]);
  }
  if (close && points.length > 1) {
    out.push([points[points.length - 1], points[0]]);
  }
  return out;
}

// ─── Coordinate system ──────────────────────────────────────────────────────
//
//   y = depth: 0 at the back of the floor frame, increases forward
//   x = width: centered on 0, ±3 for the 600mm frame width
//   z = height: 0 on the floor, up
//
// In iso projection, the front of the rig (large y) ends up to the lower-left
// of the image and the back (small y) to the upper-right.

// ─── Frame ──────────────────────────────────────────────────────────────────

const RAIL_X = 2.8;
const FRAME_BACK_Y = 0.5;
const FRAME_FRONT_Y = 12.5;

const frameEdges: Edge[] = [
  // Two long floor rails
  [[-RAIL_X, FRAME_BACK_Y, 0], [-RAIL_X, FRAME_FRONT_Y, 0]],
  [[RAIL_X, FRAME_BACK_Y, 0], [RAIL_X, FRAME_FRONT_Y, 0]],
  // Three cross members
  [[-RAIL_X, FRAME_BACK_Y, 0], [RAIL_X, FRAME_BACK_Y, 0]],
  [[-RAIL_X, 6.5, 0], [RAIL_X, 6.5, 0]],
  [[-RAIL_X, FRAME_FRONT_Y, 0], [RAIL_X, FRAME_FRONT_Y, 0]],
  // Seat support risers — angled brackets rising from the back of the rails
  [[-RAIL_X, 1.5, 0], [-RAIL_X + 0.3, 2.6, 3.0]],
  [[RAIL_X, 1.5, 0], [RAIL_X - 0.3, 2.6, 3.0]],
  [[-RAIL_X + 0.3, 2.6, 3.0], [RAIL_X - 0.3, 2.6, 3.0]],
  // Diagonal back-bracing tubes
  [[-RAIL_X, FRAME_BACK_Y, 0], [-RAIL_X + 0.3, 2.6, 3.0]],
  [[RAIL_X, FRAME_BACK_Y, 0], [RAIL_X - 0.3, 2.6, 3.0]],
];

// ─── Seat shell ─────────────────────────────────────────────────────────────

const SEAT_BASE_BACK_Y = 1.6;
const SEAT_BASE_FRONT_Y = 5.8;
const SEAT_CUSHION_Z = 3.4;
const BOLSTER_X = 2.7;
const BOLSTER_Z = 4.6;

// Seat base — a U-trough across, sampled as bezier curves at front and back
const seatBaseFront = bezierQuad(
  [-BOLSTER_X, SEAT_BASE_FRONT_Y, BOLSTER_Z],
  [0, SEAT_BASE_FRONT_Y, SEAT_CUSHION_Z - 0.3],
  [BOLSTER_X, SEAT_BASE_FRONT_Y, BOLSTER_Z],
  18,
);

const seatBaseBack = bezierQuad(
  [-BOLSTER_X, SEAT_BASE_BACK_Y, BOLSTER_Z],
  [0, SEAT_BASE_BACK_Y, SEAT_CUSHION_Z - 0.5],
  [BOLSTER_X, SEAT_BASE_BACK_Y, BOLSTER_Z],
  18,
);

// A mid cross-section of the seat base, slightly deeper (driver's hip area)
const seatBaseMid = bezierQuad(
  [-BOLSTER_X, (SEAT_BASE_BACK_Y + SEAT_BASE_FRONT_Y) / 2, BOLSTER_Z + 0.1],
  [0, (SEAT_BASE_BACK_Y + SEAT_BASE_FRONT_Y) / 2, SEAT_CUSHION_Z - 0.6],
  [BOLSTER_X, (SEAT_BASE_BACK_Y + SEAT_BASE_FRONT_Y) / 2, BOLSTER_Z + 0.1],
  18,
);

// Side bolster ridge lines connecting front, mid, back
const seatBaseSideEdges: Edge[] = [
  [[-BOLSTER_X, SEAT_BASE_BACK_Y, BOLSTER_Z], [-BOLSTER_X, SEAT_BASE_FRONT_Y, BOLSTER_Z]],
  [[BOLSTER_X, SEAT_BASE_BACK_Y, BOLSTER_Z], [BOLSTER_X, SEAT_BASE_FRONT_Y, BOLSTER_Z]],
];

// Seat back — tilted 29° from vertical
const SEAT_BACK_TILT = (29 * Math.PI) / 180;
const SEAT_BACK_LEN = 6.6;
const SEAT_BACK_TOP_Y =
  SEAT_BASE_BACK_Y - SEAT_BACK_LEN * Math.sin(SEAT_BACK_TILT);
const SEAT_BACK_TOP_Z =
  BOLSTER_Z + SEAT_BACK_LEN * Math.cos(SEAT_BACK_TILT);

// Top of seat back narrows at the shoulders
const SEAT_TOP_X = 1.95;

// Helper: a point along the tilted seat back at a given distance from the base
function alongBack(distance: number, x: number): P3 {
  return [
    x,
    SEAT_BASE_BACK_Y - distance * Math.sin(SEAT_BACK_TILT),
    BOLSTER_Z + distance * Math.cos(SEAT_BACK_TILT),
  ];
}

const seatBackEdges: Edge[] = [
  // Side bolster lines (left and right) running up the back, narrowing
  [[-BOLSTER_X, SEAT_BASE_BACK_Y, BOLSTER_Z], [-SEAT_TOP_X - 0.15, SEAT_BACK_TOP_Y, SEAT_BACK_TOP_Z]],
  [[BOLSTER_X, SEAT_BASE_BACK_Y, BOLSTER_Z], [SEAT_TOP_X + 0.15, SEAT_BACK_TOP_Y, SEAT_BACK_TOP_Z]],
  // Top edge of the seat back
  [[-SEAT_TOP_X - 0.15, SEAT_BACK_TOP_Y, SEAT_BACK_TOP_Z], [SEAT_TOP_X + 0.15, SEAT_BACK_TOP_Y, SEAT_BACK_TOP_Z]],
  // Stitching ribs across the back at three heights — suggests the panel layout
  [alongBack(1.2, -1.7), alongBack(1.2, 1.7)],
  [alongBack(2.6, -1.85), alongBack(2.6, 1.85)],
  [alongBack(4.2, -1.85), alongBack(4.2, 1.85)],
  [alongBack(5.4, -1.65), alongBack(5.4, 1.65)],
  // Center spine (vertical line down the middle of the back)
  [alongBack(0.4, 0), alongBack(SEAT_BACK_LEN - 0.3, 0)],
];

// Headrest — narrower top section, slight forward bulge (toward driver)
const HEADREST_X = 0.95;
const HEADREST_TOP_Z = SEAT_BACK_TOP_Z + 0.5;
const HEADREST_TOP_Y = SEAT_BACK_TOP_Y + 0.2; // bulges slightly toward driver

const headrestEdges: Edge[] = [
  // Sides
  [[-SEAT_TOP_X, SEAT_BACK_TOP_Y, SEAT_BACK_TOP_Z], [-HEADREST_X, HEADREST_TOP_Y, HEADREST_TOP_Z]],
  [[SEAT_TOP_X, SEAT_BACK_TOP_Y, SEAT_BACK_TOP_Z], [HEADREST_X, HEADREST_TOP_Y, HEADREST_TOP_Z]],
  // Top edge
  [[-HEADREST_X, HEADREST_TOP_Y, HEADREST_TOP_Z], [HEADREST_X, HEADREST_TOP_Y, HEADREST_TOP_Z]],
];

// ─── Wheel post + wheelbase + steering wheel ────────────────────────────────

const WHEEL_POST_TOP_Z = 3.9;
const WHEEL_POST_Y = 11.0;

const wheelPostEdges: Edge[] = [
  // Two parallel uprights
  [[-1.05, WHEEL_POST_Y, 0], [-1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z]],
  [[1.05, WHEEL_POST_Y, 0], [1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z]],
  // Top cross brace
  [[-1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z]],
  // Diagonal supports forward to the front of the frame
  [[-1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [-RAIL_X, FRAME_FRONT_Y, 0]],
  [[1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [RAIL_X, FRAME_FRONT_Y, 0]],
  // Diagonal supports back to mid frame
  [[-1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [-RAIL_X, 6.5, 0]],
  [[1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [RAIL_X, 6.5, 0]],
];

// Wheelbase cylinder — axis tilted 42° up from horizontal, pointing back
const WB_TILT = (42 * Math.PI) / 180;
const WB_AXIS: P3 = [0, -Math.cos(WB_TILT), Math.sin(WB_TILT)];
const WB_FRONT_CENTER: P3 = [0, WHEEL_POST_Y, WHEEL_POST_TOP_Z];
const WB_LENGTH = 2.8;
const WB_BACK_CENTER: P3 = [
  WB_FRONT_CENTER[0] + WB_LENGTH * WB_AXIS[0],
  WB_FRONT_CENTER[1] + WB_LENGTH * WB_AXIS[1],
  WB_FRONT_CENTER[2] + WB_LENGTH * WB_AXIS[2],
];
const WB_RADIUS = 0.55;
const WB_B1: P3 = [1, 0, 0];
const WB_B2: P3 = cross(WB_AXIS, WB_B1); // (0, sin42, cos42) approx

const wbFrontRing = circle3D(WB_FRONT_CENTER, WB_RADIUS, WB_B1, WB_B2, 32);
const wbBackRing = circle3D(WB_BACK_CENTER, WB_RADIUS, WB_B1, WB_B2, 32);

const wheelbaseEdges: Edge[] = [
  // Four longitudinal lines connecting front and back rings
  [wbFrontRing[0], wbBackRing[0]],
  [wbFrontRing[8], wbBackRing[8]],
  [wbFrontRing[16], wbBackRing[16]],
  [wbFrontRing[24], wbBackRing[24]],
];

// Steering wheel — circle in plane perpendicular to WB_AXIS
const WHEEL_BACK_OFFSET = 0.55;
const WHEEL_CENTER: P3 = [
  WB_BACK_CENTER[0] + WHEEL_BACK_OFFSET * WB_AXIS[0],
  WB_BACK_CENTER[1] + WHEEL_BACK_OFFSET * WB_AXIS[1],
  WB_BACK_CENTER[2] + WHEEL_BACK_OFFSET * WB_AXIS[2],
];
const WHEEL_RADIUS = 1.55;

const wheelOuter = circle3D(WHEEL_CENTER, WHEEL_RADIUS, WB_B1, WB_B2, 64);
const wheelInner = circle3D(WHEEL_CENTER, WHEEL_RADIUS * 0.88, WB_B1, WB_B2, 56);
const wheelHub = circle3D(WHEEL_CENTER, WHEEL_RADIUS * 0.32, WB_B1, WB_B2, 32);

// Three Y-pattern spokes from hub to inner rim
const wheelSpokes: Edge[] = [];
for (const angleDeg of [90, 210, 330]) {
  const t = (angleDeg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const innerR = WHEEL_RADIUS * 0.32;
  const outerR = WHEEL_RADIUS * 0.88;
  const inner: P3 = [
    WHEEL_CENTER[0] + innerR * (c * WB_B1[0] + s * WB_B2[0]),
    WHEEL_CENTER[1] + innerR * (c * WB_B1[1] + s * WB_B2[1]),
    WHEEL_CENTER[2] + innerR * (c * WB_B1[2] + s * WB_B2[2]),
  ];
  const outer: P3 = [
    WHEEL_CENTER[0] + outerR * (c * WB_B1[0] + s * WB_B2[0]),
    WHEEL_CENTER[1] + outerR * (c * WB_B1[1] + s * WB_B2[1]),
    WHEEL_CENTER[2] + outerR * (c * WB_B1[2] + s * WB_B2[2]),
  ];
  wheelSpokes.push([inner, outer]);
}

// ─── Pedal arm + plate + pedals ─────────────────────────────────────────────

const PEDAL_ARM_END_Y = 13.6;
const PEDAL_ARM_END_Z = 0.35;
const PEDAL_RAIL_X = 0.75;

const pedalArmEdges: Edge[] = [
  // Two arm rails extending forward from the front of the frame, narrower
  // than the floor frame (they sit between the floor rails)
  [[-PEDAL_RAIL_X, FRAME_FRONT_Y, 0], [-PEDAL_RAIL_X, PEDAL_ARM_END_Y, PEDAL_ARM_END_Z]],
  [[PEDAL_RAIL_X, FRAME_FRONT_Y, 0], [PEDAL_RAIL_X, PEDAL_ARM_END_Y, PEDAL_ARM_END_Z]],
  // Cross member at the end
  [[-PEDAL_RAIL_X, PEDAL_ARM_END_Y, PEDAL_ARM_END_Z], [PEDAL_RAIL_X, PEDAL_ARM_END_Y, PEDAL_ARM_END_Z]],
  // Diagonal braces from the wheel post top down to the pedal arm end —
  // this is the visual anchor that makes the pedals read as part of the rig
  [[-1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [-PEDAL_RAIL_X, PEDAL_ARM_END_Y, PEDAL_ARM_END_Z]],
  [[1.05, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [PEDAL_RAIL_X, PEDAL_ARM_END_Y, PEDAL_ARM_END_Z]],
];

// Pedal plate — tilted 20° from vertical, leaning FORWARD so the back
// surface (where the pedals attach) faces back-and-up toward the driver
const PEDAL_TILT = (20 * Math.PI) / 180;
const PEDAL_PLATE_HEIGHT = 1.7;
const PLATE_BOTTOM_Y = PEDAL_ARM_END_Y;
const PLATE_BOTTOM_Z = PEDAL_ARM_END_Z;
const PLATE_TOP_Y = PLATE_BOTTOM_Y + PEDAL_PLATE_HEIGHT * Math.sin(PEDAL_TILT);
const PLATE_TOP_Z = PLATE_BOTTOM_Z + PEDAL_PLATE_HEIGHT * Math.cos(PEDAL_TILT);

const PLATE_HALF_W = 1.25;
const pedalPlateEdges: Edge[] = [
  [[-PLATE_HALF_W, PLATE_BOTTOM_Y, PLATE_BOTTOM_Z], [-PLATE_HALF_W, PLATE_TOP_Y, PLATE_TOP_Z]],
  [[PLATE_HALF_W, PLATE_BOTTOM_Y, PLATE_BOTTOM_Z], [PLATE_HALF_W, PLATE_TOP_Y, PLATE_TOP_Z]],
  [[-PLATE_HALF_W, PLATE_TOP_Y, PLATE_TOP_Z], [PLATE_HALF_W, PLATE_TOP_Y, PLATE_TOP_Z]],
  [[-PLATE_HALF_W, PLATE_BOTTOM_Y, PLATE_BOTTOM_Z], [PLATE_HALF_W, PLATE_BOTTOM_Y, PLATE_BOTTOM_Z]],
];

// Each pedal: a small extruded face on the plate, sticking back toward the driver
function makePedal(centerX: number): Edge[] {
  const w = 0.42;
  const h = 0.55;
  const d = 0.6;

  // Position on the (forward-leaning) plate, about 40% up from the bottom
  const localBase = 0.4;
  const baseY = PLATE_BOTTOM_Y + localBase * Math.sin(PEDAL_TILT);
  const baseZ = PLATE_BOTTOM_Z + localBase * Math.cos(PEDAL_TILT);
  const topY = baseY + h * Math.sin(PEDAL_TILT);
  const topZ = baseZ + h * Math.cos(PEDAL_TILT);

  // Back face (against the plate)
  const a: P3 = [centerX - w / 2, baseY, baseZ];
  const b: P3 = [centerX + w / 2, baseY, baseZ];
  const c: P3 = [centerX + w / 2, topY, topZ];
  const dPt: P3 = [centerX - w / 2, topY, topZ];

  // Extrude along the plate's back-surface normal — for a forward-leaning
  // plate that's (0, -cos θ, +sin θ): back-toward-driver and up-toward-foot.
  const nY = -d * Math.cos(PEDAL_TILT);
  const nZ = +d * Math.sin(PEDAL_TILT);

  const a2: P3 = [a[0], a[1] + nY, a[2] + nZ];
  const b2: P3 = [b[0], b[1] + nY, b[2] + nZ];
  const c2: P3 = [c[0], c[1] + nY, c[2] + nZ];
  const d2: P3 = [dPt[0], dPt[1] + nY, dPt[2] + nZ];

  return [
    // Back face
    [a, b], [b, c], [c, dPt], [dPt, a],
    // Front (extruded) face
    [a2, b2], [b2, c2], [c2, d2], [d2, a2],
    // Connecting edges
    [a, a2], [b, b2], [c, c2], [dPt, d2],
  ];
}

const pedalsEdges: Edge[] = [
  ...makePedal(-0.75), // clutch
  ...makePedal(0), // brake
  ...makePedal(0.75), // throttle
];

// ─── Monitor mount + curved monitor + top stabilizer arch ───────────────────

const MONITOR_POST_TOP_Z = 7.6;

const monitorMountEdges: Edge[] = [
  // Vertical post rising from the wheel post top cross brace
  [[0, WHEEL_POST_Y, WHEEL_POST_TOP_Z], [0, WHEEL_POST_Y, MONITOR_POST_TOP_Z]],
  // Short forward arm to the monitor's mounting point
  [[0, WHEEL_POST_Y, MONITOR_POST_TOP_Z], [0, WHEEL_POST_Y - 0.3, MONITOR_POST_TOP_Z]],
];

// Curved ultrawide monitor — sample top + bottom edges as polylines
const MON_W = 7.5;
const MON_H = 3.6;
const MON_Y_BASE = WHEEL_POST_Y - 0.3;
const MON_BEND = 0.9; // wraps toward the driver
const MON_Z_BOTTOM = MONITOR_POST_TOP_Z;
const MON_Z_TOP = MON_Z_BOTTOM + MON_H;
const MON_SAMPLES = 11;

function curvedMonEdge(z: number): P3[] {
  return Array.from({ length: MON_SAMPLES }, (_, i) => {
    const t = (i / (MON_SAMPLES - 1)) * 2 - 1; // -1..1
    const x = t * (MON_W / 2);
    // Concave: edges further forward (high y), center pulled toward driver
    // Concave wrap: edges curl back toward the driver, center stays at base
    const y = MON_Y_BASE - t * t * MON_BEND;
    return [x, y, z] as P3;
  });
}

const monBottomPolyline = curvedMonEdge(MON_Z_BOTTOM);
const monTopPolyline = curvedMonEdge(MON_Z_TOP);

const monitorEdges: Edge[] = [
  ...pointsToEdges(monBottomPolyline),
  ...pointsToEdges(monTopPolyline),
  // Vertical sides + center support line
  [monBottomPolyline[0], monTopPolyline[0]],
  [monBottomPolyline[MON_SAMPLES - 1], monTopPolyline[MON_SAMPLES - 1]],
  [monBottomPolyline[(MON_SAMPLES - 1) / 2], monTopPolyline[(MON_SAMPLES - 1) / 2]],
];

// ─── Group + project + pack into path strings ──────────────────────────────

// Group edges by reveal phase
const groupFrame: Edge[] = [...frameEdges, ...wheelPostEdges, ...pedalArmEdges];

const groupSeat: Edge[] = [
  ...pointsToEdges(seatBaseFront),
  ...pointsToEdges(seatBaseBack),
  ...pointsToEdges(seatBaseMid),
  ...seatBaseSideEdges,
  ...seatBackEdges,
  ...headrestEdges,
];

const groupWheelbase: Edge[] = [...wheelbaseEdges];

const groupPedals: Edge[] = [...pedalPlateEdges, ...pedalsEdges];

const groupMonitor: Edge[] = [...monitorMountEdges, ...monitorEdges];

const groupWheel: Edge[] = [
  ...pointsToEdges(wheelOuter, true),
  ...pointsToEdges(wheelInner, true),
  ...pointsToEdges(wheelHub, true),
  ...wheelSpokes,
];

// Compute bounding box across everything
const allPoints = [
  ...groupFrame,
  ...groupSeat,
  ...groupWheelbase,
  ...groupPedals,
  ...groupMonitor,
  ...groupWheel,
].flatMap((e) => [iso(e[0]), iso(e[1])] as const);

const xs = allPoints.map((p) => p[0]);
const ys = allPoints.map((p) => p[1]);
const minX = Math.min(...xs);
const maxX = Math.max(...xs);
const minY = Math.min(...ys);
const maxY = Math.max(...ys);

const PAD = 16;
const VBW = 600;
const VBH = 460;
const contentW = maxX - minX;
const contentH = maxY - minY;
const fitScale = Math.min(
  (VBW - 2 * PAD) / contentW,
  (VBH - 2 * PAD) / contentH,
);
const drawnW = contentW * fitScale;
const drawnH = contentH * fitScale;
const offsetX = (VBW - drawnW) / 2 - minX * fitScale;
const offsetY = (VBH - drawnH) / 2 - minY * fitScale;

const tx = (x: number) => x * fitScale + offsetX;
const ty = (y: number) => y * fitScale + offsetY;
const fmt = (n: number) => n.toFixed(2);

function edgesToPath(edges: Edge[]): string {
  return edges
    .map(([a, b]) => {
      const [ax, ay] = iso(a);
      const [bx, by] = iso(b);
      return `M${fmt(tx(ax))} ${fmt(ty(ay))}L${fmt(tx(bx))} ${fmt(ty(by))}`;
    })
    .join(" ");
}

const pathFrame = edgesToPath(groupFrame);
const pathSeat = edgesToPath(groupSeat);
const pathWheelbase = edgesToPath(groupWheelbase);
const pathPedals = edgesToPath(groupPedals);
const pathMonitor = edgesToPath(groupMonitor);
const pathWheel = edgesToPath(groupWheel);

// ─── Render ─────────────────────────────────────────────────────────────────

const ease = [0.22, 1, 0.36, 1] as const;

function DrawPath({
  d,
  delay,
  duration,
}: {
  d: string;
  delay: number;
  duration: number;
}) {
  return (
    <motion.path
      d={d}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{
        pathLength: { duration, delay, ease },
        opacity: { duration: 0.5, delay, ease },
      }}
    />
  );
}

export function RigDiagram({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${VBW} ${VBH}`}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <DrawPath d={pathFrame} delay={0.3} duration={1.6} />
      <DrawPath d={pathSeat} delay={1.0} duration={1.5} />
      <DrawPath d={pathWheelbase} delay={1.8} duration={0.7} />
      <DrawPath d={pathPedals} delay={2.1} duration={1.0} />
      <DrawPath d={pathMonitor} delay={2.5} duration={1.4} />
      <DrawPath d={pathWheel} delay={3.0} duration={1.1} />
    </svg>
  );
}
