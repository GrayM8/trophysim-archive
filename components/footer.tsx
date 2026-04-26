import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { InstagramIcon, LinkedInIcon } from "@/components/icons/social";
import { site } from "@/lib/site";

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

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            {site.tagline}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <span className="label-spaced text-muted-foreground">Site</span>
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-foreground/80 hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <span className="label-spaced text-muted-foreground">Contact</span>
          <a
            href={`mailto:${site.email.contact}`}
            className="inline-flex items-center gap-2 text-sm text-foreground/80 hover:text-foreground"
          >
            <Mail className="size-4" />
            {site.email.contact}
          </a>
          {site.social.length > 0 && (
            <div className="mt-2 flex items-center gap-3">
              {site.social.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="inline-flex size-9 items-center justify-center rounded-sm border border-border/60 text-foreground/70 transition-colors hover:border-gold hover:text-gold"
                >
                  {s.icon === "instagram" ? (
                    <InstagramIcon className="size-4" />
                  ) : (
                    <LinkedInIcon className="size-4" />
                  )}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-6 text-center text-xs text-muted-foreground md:flex-row md:items-center md:text-left">
          <span>
            © {new Date().getFullYear()} {site.legalName}. All rights reserved.
          </span>
          <div className="flex items-center gap-5">
            <Link
              href="/privacy"
              className="text-[11px] text-muted-foreground/60 transition-colors hover:text-foreground"
            >
              Privacy
            </Link>
            <span className="label-spaced inline-flex items-center gap-2">
              Austin, Texas
              <USFlag className="h-4 w-auto" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
