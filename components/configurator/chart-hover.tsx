"use client";

import { useRef, useState } from "react";
import { formatPrice } from "@/lib/configurator/format";

type HoverPoint = { day: string; priceCents: number; x: number; y: number };

function labelDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Interaction layer for the server-rendered price chart: crosshair, active
 * dot, and a house-styled tooltip that snaps to the nearest day. Positions
 * are percentages of the container, so it tracks the SVG's responsive
 * viewBox scaling exactly. Pointer events cover mouse and touch.
 */
export function ChartHover({
  points,
  w,
  h,
  px,
  py,
  markerCents,
}: {
  points: HoverPoint[];
  w: number;
  h: number;
  px: number;
  py: number;
  markerCents?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  function onMove(e: React.PointerEvent) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || points.length === 0) return;
    const vx = ((e.clientX - rect.left) / rect.width) * w;
    const t = (vx - px) / (w - 2 * px);
    const i = Math.round(t * (points.length - 1));
    setActive(Math.max(0, Math.min(points.length - 1, i)));
  }

  const p = active !== null ? points[active] : null;
  const leftPct = p ? (p.x / w) * 100 : 0;
  const topPct = p ? (p.y / h) * 100 : 0;
  const flip = p ? p.x > w * 0.65 : false;

  return (
    <div
      ref={ref}
      // pan-y (not touch-none): vertical scrolling must still chain to the
      // page — charts cover a large share of the watchlist on mobile.
      className="absolute inset-0 cursor-crosshair touch-pan-y"
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => setActive(null)}
    >
      {p && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute w-px bg-gold/60"
            style={{
              left: `${leftPct}%`,
              top: `${(py / h) * 100}%`,
              height: `${((h - 2 * py) / h) * 100}%`,
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold bg-background"
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
          />
          <div
            role="status"
            className={`pointer-events-none absolute z-10 -translate-y-full whitespace-nowrap rounded-sm border border-border bg-popover px-2.5 py-1.5 text-xs shadow-lg ${
              flip ? "-translate-x-full" : ""
            }`}
            style={{ left: `${leftPct}%`, top: `${Math.max(topPct - 5, 10)}%` }}
          >
            <span className="font-medium">{formatPrice(p.priceCents)}</span>
            <span className="text-muted-foreground"> · {labelDate(p.day)}</span>
            {markerCents !== undefined && (
              <span
                className={
                  p.priceCents < markerCents
                    ? "block text-gold"
                    : "block text-muted-foreground"
                }
              >
                {p.priceCents < markerCents
                  ? `${formatPrice(markerCents - p.priceCents)} under target`
                  : p.priceCents === markerCents
                    ? "at target"
                    : `${formatPrice(p.priceCents - markerCents)} over target`}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
