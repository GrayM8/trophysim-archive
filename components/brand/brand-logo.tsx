import { existsSync } from "node:fs";
import path from "node:path";
import { cn } from "@/lib/utils";

const PUBLIC_DIR = path.join(process.cwd(), "public");

/**
 * Returns true if a file exists under /public at module load time.
 * This is a server-only check; the result is baked into the static build.
 */
function publicFileExists(relPath: string) {
  try {
    return existsSync(path.join(PUBLIC_DIR, relPath));
  } catch {
    return false;
  }
}

export type BrandEntry = {
  /** Display name — used as the wordmark fallback and the alt text. */
  name: string;
  /**
   * SVG filename relative to `/public/brands/`.
   * If the file is missing, the wordmark fallback is rendered instead.
   */
  file?: string;
  /** Optional href for the brand's site. Renders as a link when present. */
  href?: string;
};

/**
 * Renders a brand logo SVG when the file is present in /public/brands/,
 * and falls back to a styled wordmark in Barlow Condensed otherwise.
 *
 * Logos are rendered in currentColor — supply monochrome SVGs (or SVGs
 * without baked fills) so the marquee can drive color via Tailwind.
 */
export function BrandLogo({
  name,
  file,
  className,
}: {
  name: string;
  file?: string;
  className?: string;
}) {
  const hasFile = file ? publicFileExists(`brands/${file}`) : false;

  if (hasFile && file) {
    return (
      <span
        className={cn(
          "inline-flex h-8 items-center text-current",
          "[&_svg]:h-full [&_svg]:w-auto",
          className,
        )}
        aria-label={name}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/brands/${file}`}
          alt={name}
          className="h-full w-auto object-contain"
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "font-display text-2xl font-semibold uppercase tracking-[0.18em] whitespace-nowrap",
        className,
      )}
    >
      {name}
    </span>
  );
}
