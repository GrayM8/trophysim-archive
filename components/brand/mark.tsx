/**
 * TrophySim brand mark variants — trophy silhouettes.
 * Temporary holdovers until a designer delivers the real mark.
 *
 * All variants use `currentColor` for fill so the caller controls hue
 * via a Tailwind `text-*` class. Designed on a 32×32 grid so they work
 * well as favicons too.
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

/** Angular modern cup — inverted trapezoid, no handles, tiered base. */
export function TrophyAngular({ className }: MarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M7 6 L25 6 L22 14 L10 14 Z" />
      <rect x="14" y="14" width="4" height="8" />
      <rect x="11" y="22" width="10" height="2" />
      <rect x="9" y="24" width="14" height="3" rx="0.5" />
    </svg>
  );
}

/** Tall chalice — slender goblet with a knob on the stem. */
export function TrophyChalice({ className }: MarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M10 4 h12 v9 a6 6 0 0 1 -12 0 z" />
      <rect x="14.5" y="18" width="3" height="3" />
      <circle cx="16" cy="22.5" r="2" />
      <rect x="14.5" y="24" width="3" height="2" />
      <rect x="11" y="26" width="10" height="2" rx="0.5" />
    </svg>
  );
}

/** Cup crowned with a star — championship / winner's spotlight. */
export function TrophyStar({ className }: MarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <polygon points="16,2 17.8,6 22,6 18.5,8.5 20,13 16,10 12,13 13.5,8.5 10,6 14.2,6" />
      <path d="M9 14 h14 v4 a7 7 0 0 1 -14 0 z" />
      <path d="M9 15 h-2 a2 2 0 0 0 2 2 v-1 a1 1 0 0 1 -1 -1 z" />
      <path d="M23 15 h2 a2 2 0 0 1 -2 2 v-1 a1 1 0 0 0 1 -1 z" />
      <rect x="14.5" y="21" width="3" height="4" />
      <rect x="10" y="25" width="12" height="3" rx="0.5" />
    </svg>
  );
}

/** Pedestal trophy — small cup on a prominent tiered podium. */
export function TrophyPodium({ className }: MarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M12 5 h8 v4 a4 4 0 0 1 -8 0 z" />
      <rect x="15" y="13" width="2" height="3" />
      <rect x="12" y="16" width="8" height="2.5" />
      <rect x="10" y="19" width="12" height="3" />
      <rect x="8" y="22.5" width="16" height="3.5" rx="0.5" />
    </svg>
  );
}

/** Winged / swept trophy — central cup flanked by wing sweeps (F1 feel). */
export function TrophyWinged({ className }: MarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M12 5 h8 v6 a4 4 0 0 1 -8 0 z" />
      <path d="M12 6 Q 6 8 3 12 L 8 12 Q 10 9 12 8 Z" />
      <path d="M20 6 Q 26 8 29 12 L 24 12 Q 22 9 20 8 Z" />
      <rect x="15" y="15" width="2" height="5" />
      <rect x="10" y="20" width="12" height="3" rx="0.5" />
    </svg>
  );
}
