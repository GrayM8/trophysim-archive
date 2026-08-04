import { formatPrice } from "@/lib/configurator/format";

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
}: {
  points: DailyPrice[];
  /** Overrides the default footnote (e.g. "Build total, best price per day"). */
  caption?: string;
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
  let min = low;
  let max = high;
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
        <Stat label="Current" value={formatPrice(current)} strong />
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Best price over time: low ${formatPrice(low)}, high ${formatPrice(high)}, currently ${formatPrice(current)}`}
        className="mt-3 h-auto w-full"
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
        <path d={area} className="fill-gold" opacity="0.08" />
        <path
          d={line}
          className="stroke-gold"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <circle
            key={p.day}
            cx={x(i)}
            cy={y(p.priceCents)}
            r="8"
            fill="transparent"
            className="hover:fill-gold/20"
          >
            <title>{`${formatPrice(p.priceCents)} · ${labelDate(p.day)}`}</title>
          </circle>
        ))}
      </svg>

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
