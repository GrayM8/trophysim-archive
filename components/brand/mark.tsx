/**
 * Simple geometric trophy mark — kept as a backup for the raster hex logo.
 * Uses `currentColor` so the caller controls hue via a Tailwind `text-*` class.
 * Designed on a 32×32 grid so it also works as a favicon.
 */

type MarkProps = { className?: string };

/** Classic loving cup — round cup, two handles, stem, wide base. */
export function TrophyClassic({ className }: MarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M8 5 h16 v7 a8 8 0 0 1 -16 0 z" />
      <path d="M8 7 q-3 0 -3 3 t3 3 v-1.5 q-1.5 0 -1.5 -1.5 t1.5 -1.5 z" />
      <path d="M24 7 q3 0 3 3 t-3 3 v-1.5 q1.5 0 1.5 -1.5 t-1.5 -1.5 z" />
      <rect x="14" y="20" width="4" height="4" />
      <rect x="10" y="24" width="12" height="3" rx="0.5" />
    </svg>
  );
}
