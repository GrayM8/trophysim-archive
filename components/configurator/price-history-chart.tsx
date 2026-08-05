import { formatPrice } from "@/lib/configurator/format";
import { ChartHover } from "@/components/configurator/chart-hover";

type DailyPrice = { day: string; priceCents: number };

function labelDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Single-series best-price line, server-rendered SVG. Theme-aware via token
 * classes; per-point native tooltips; the Low/High/Current row doubles as
 * the text form of the data.
 */
export function PriceHistoryChart({
  points,
  caption,
  markerCents,
}: {
  points: DailyPrice[];
  /** Overrides the default footnote (e.g. "Build total, best price per day"). */
  caption?: string;
  /** Draws a dashed horizontal target line (e.g. a price-watch threshold). */
  markerCents?: number;
}) {
  if (points.length < 2) {
    const since = points[0] ? labelDate(points[0].day) : null;
    return (
      <p className="rounded-sm border border-border/70 bg-card px-5 py-4 text-sm text-muted-foreground">
        {since
          ? `Price tracking started ${since} — the chart appears once a few days of data exist.`
          : "Price tracking starts with the first recorded price."}
      </p>
    );
  }

  const W = 600;
  const H = 170;
  const PX = 8;
  const PY = 16;
  const values = points.map((p) => p.priceCents);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const current = values[values.length - 1];
  // The marker participates in the domain so the target line is always on-chart.
  let min = markerCents !== undefined ? Math.min(low, markerCents) : low;
  let max = markerCents !== undefined ? Math.max(high, markerCents) : high;
  if (min === max) {
    min = min * 0.95;
    max = max * 1.05;
  } else {
    const pad = (max - min) * 0.15;
    min -= pad;
    max += pad;
  }

  const x = (i: number) => PX + (i / (points.length - 1)) * (W - 2 * PX);
  const y = (v: number) => PY + (1 - (v - min) / (max - min)) * (H - 2 * PY);

  const line = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(p.priceCents).toFixed(1)}`)
    .join(" ");
  const area = `${line} L ${x(points.length - 1).toFixed(1)} ${H - PY} L ${PX} ${H - PY} Z`;

  return (
    <div className="rounded-sm border border-border/70 bg-card p-5">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
        <Stat label="Low" value={formatPrice(low)} />
        <Stat label="High" value={formatPrice(high)} />
        {markerCents !== undefined && (
          <Stat label="Target" value={formatPrice(markerCents)} />
        )}
        <Stat label="Current" value={formatPrice(current)} strong />
      </div>

      <div className="relative mt-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Best price over time: low ${formatPrice(low)}, high ${formatPrice(high)}, currently ${formatPrice(current)}`}
        className="h-auto w-full"
      >
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            x1={PX}
            x2={W - PX}
            y1={PY + t * (H - 2 * PY)}
            y2={PY + t * (H - 2 * PY)}
            className="stroke-border"
            strokeWidth="1"
            opacity="0.5"
          />
        ))}
        {markerCents !== undefined && (
          <>
            <line
              x1={PX}
              x2={W - PX}
              y1={y(markerCents)}
              y2={y(markerCents)}
              className="stroke-gold"
              strokeWidth="1.5"
              strokeDasharray="6 4"
              opacity="0.7"
            />
            <text
              x={W - PX - 2}
              y={y(markerCents) - 4}
              textAnchor="end"
              className="fill-gold text-[10px] uppercase tracking-[0.14em]"
            >
              target
            </text>
          </>
        )}
        <path d={area} className="fill-gold" opacity="0.08" />
        <path
          d={line}
          className="stroke-gold"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <ChartHover
        points={points.map((p, i) => ({
          day: p.day,
          priceCents: p.priceCents,
          x: Number(x(i).toFixed(1)),
          y: Number(y(p.priceCents).toFixed(1)),
        }))}
        w={W}
        h={H}
        px={PX}
        py={PY}
        markerCents={markerCents}
      />
      </div>

      <div className="mt-1 flex justify-between text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        <span>{labelDate(points[0].day)}</span>
        <span>{labelDate(points[points.length - 1].day)}</span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground/70">
        {caption ?? "Best available price per day (vendor offers, falling back to MSRP)."}
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </span>
      <span className={strong ? "font-display text-lg font-semibold" : "font-medium"}>
        {value}
      </span>
    </span>
  );
}
