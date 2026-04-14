import { cn } from "@/lib/utils";
import {
  TrophyAngular,
  TrophyChalice,
  TrophyClassic,
  TrophyPodium,
  TrophyStar,
  TrophyWinged,
} from "@/components/brand/mark";

/**
 * Logo lockup: trophy icon on the left + "TrophySim" wordmark on the right.
 *
 * Swap the `Mark` constant below to preview different trophy variants.
 * When the real logo lands, replace the `<Mark />` call entirely.
 */

// Change this to preview a different trophy:
//   TrophyClassic | TrophyAngular | TrophyChalice
//   TrophyStar    | TrophyPodium  | TrophyWinged
const Mark = TrophyClassic;

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 leading-none select-none",
        className,
      )}
      aria-label="TrophySim"
    >
      <Mark className="size-9 shrink-0 text-gold" />
      <span className="-translate-y-1 flex flex-col leading-none">
        <span className="font-display text-2xl font-semibold tracking-tight">
          Trophy<span className="text-gold">Sim</span>
        </span>
        <span className="-mt-[3px] text-[0.5rem] font-medium uppercase tracking-[0.28em] text-muted-foreground/50">
          Solutions LLC
        </span>
      </span>
    </span>
  );
}
