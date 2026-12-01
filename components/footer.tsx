import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { site } from "@/lib/site";
import { CATEGORY_DEFS } from "@/lib/configurator/specs";

export function USFlag({ className }: { className?: string }) {
  // 13 stripes (7 red, 6 white) + blue canton over top 7 stripes (40% width).
  // viewBox uses integer-multiple stripe heights so rasterizing at any size
  // produces uniform stripes without crispEdges artifacts.
  return (
    <svg
      viewBox="0 0 247 130"
      aria-label="United States"
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      <rect width="247" height="130" fill="#b22234" />
      {[1, 3, 5, 7, 9, 11].map((i) => (
        <rect
          key={i}
          x="0"
          y={i * 10}
          width="247"
          height="10"
          fill="#ffffff"
        />
      ))}
      <rect width="98.8" height="70" fill="#3c3b6e" />
    </svg>
  );
}

const partCategories = [...CATEGORY_DEFS].sort(
  (a, b) => a.sortOrder - b.sortOrder,
);

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-4 sm:col-span-2 md:col-span-1">
            <Logo />
            <p className="max-w-sm text-sm text-muted-foreground">
              {site.tagline}
            </p>
          </div>

          {site.footerNav.map((group) => (
            <div key={group.label} className="flex flex-col gap-3">
              <span className="label-spaced text-muted-foreground">
                {group.label}
              </span>
              {group.links.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm text-foreground/80 hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ))}

          {/* ARCHIVE: the contact column (founder emails + social icons) was
              removed — see lib/site.ts for why no address may appear. */}
          <div className="flex flex-col gap-3">
            <span className="label-spaced text-muted-foreground">Archive</span>
            <p className="text-sm text-foreground/80">
              {site.name} closed in {site.archive.closedLabel}. This site is
              an archived demo; prices and availability are frozen as of{" "}
              {site.archive.frozenAsOf}.
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-border/40 pt-6">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/60">
            Parts by category
          </span>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {partCategories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/parts/${c.id}`}
                  className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-6 text-center text-xs text-muted-foreground md:flex-row md:items-center md:text-left">
          <span>
            © 2026 {site.legalName}. All rights reserved.
          </span>
          <span className="label-spaced inline-flex items-center gap-2">
            Austin, Texas
            <USFlag className="h-4 w-auto" />
          </span>
        </div>
      </div>
    </footer>
  );
}
