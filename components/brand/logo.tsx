import { cn } from "@/lib/utils";

/**
 * Wordmark logo. Pure type until the SVG mark lands — see NOTES.md.
 * Uses Barlow Condensed for the wordmark and Barlow for the spaced lockup.
 */
export function Logo({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "compact";
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-col leading-none select-none",
        className,
      )}
      aria-label="TrophySim"
    >
      <span className="font-display text-2xl font-semibold tracking-tight">
        Trophy<span className="text-gold">Sim</span>
      </span>
      {variant === "default" && (
        <span className="label-spaced mt-1 text-[0.55rem] text-muted-foreground">
          Sim Solutions
        </span>
      )}
    </span>
  );
}
