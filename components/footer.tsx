import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { site } from "@/lib/site";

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
            className="text-sm text-foreground/80 hover:text-foreground"
          >
            {site.email.contact}
          </a>
          <span className="text-sm text-muted-foreground">{site.domains.primary}</span>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-6 py-6 text-xs text-muted-foreground md:flex-row md:items-center">
          <span>
            © {new Date().getFullYear()} {site.legalName}. All rights reserved.
          </span>
          <span className="label-spaced">Texas · USA</span>
        </div>
      </div>
    </footer>
  );
}
