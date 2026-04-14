import { cn } from "@/lib/utils";

/**
 * Logo lockup: trophy mark on the left + "TrophySim" wordmark on the right.
 * Temporary raster mark — swap to SVG once the final artwork lands.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 leading-none select-none",
        className,
      )}
      aria-label="TrophySim"
    >
      {/* Swap between /logo_gem.png and /logo_ch.png to preview. */}
      <img
        src="/logo_ch.png"
        alt=""
        width={600}
        height={600}
        className="h-9 w-auto shrink-0"
      />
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
