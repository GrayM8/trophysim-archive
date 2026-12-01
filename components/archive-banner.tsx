import { site } from "@/lib/site";

/**
 * Site-wide archive notice, rendered above the nav on every page. Carbon
 * strip in both themes with a gold rule and the house `rounded-sm` tag —
 * same pill language as the platform badges in the configurator.
 */
export function ArchiveBanner() {
  return (
    <div
      role="note"
      aria-label="Archived site"
      className="border-b border-gold/40 bg-carbon text-ivory"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-xs leading-snug sm:px-6">
        <span className="rounded-sm border border-gold/60 bg-gold/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-soft">
          Archive
        </span>
        <span className="text-ivory/85">
          {site.name} closed in {site.archive.closedLabel}. This is an archived
          demo. Prices and availability are frozen as of{" "}
          {site.archive.frozenAsOf}.
        </span>
      </div>
    </div>
  );
}
