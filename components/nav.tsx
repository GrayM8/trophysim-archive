"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  NavAccount,
  NavAccountMobile,
} from "@/components/auth/nav-account";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

function subscribeScroll(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  window.addEventListener("resize", cb);
  return () => {
    window.removeEventListener("scroll", cb);
    window.removeEventListener("resize", cb);
  };
}

/**
 * True once the user scrolls past the first viewport — the hero (and its
 * signature underline) is out of view, so the nav one can take over
 * without two curved underlines on screen at once (per Gray).
 */
function usePastFold(): boolean {
  return useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > window.innerHeight * 0.9,
    () => false,
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const pastFold = usePastFold();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center" aria-label="TrophySim — home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {site.nav.slice(0, -1).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative label-spaced text-foreground/80 transition-colors hover:text-foreground"
            >
              {item.label}
              {item.href === "/builder" && (
                <svg
                  aria-hidden
                  viewBox="0 0 300 14"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-x-0 -bottom-1.5 h-1 w-full overflow-visible text-gold"
                >
                  <AnimatePresence>
                    {pastFold && (
                      <motion.path
                        d="M 4 11 Q 150 1 296 11"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 1 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.18 } }}
                        transition={{ duration: 0.7, ease }}
                      />
                    )}
                  </AnimatePresence>
                </svg>
              )}
            </Link>
          ))}
          <ThemeToggle />
          <Link
            href="/contact"
            className="group inline-flex h-9 items-center gap-2 rounded-sm border border-gold bg-gold px-5 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Get a quote
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
          <NavAccount />
        </nav>

        <div className="flex items-center gap-3 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "md:hidden border-t border-border/60 bg-background overflow-hidden transition-[max-height,opacity] duration-300",
          open ? "max-h-80 opacity-100" : "max-h-0 opacity-0",
        )}
      >
        <nav className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-4">
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="label-spaced rounded-sm px-3 py-3 text-foreground/80 hover:bg-muted hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <NavAccountMobile onNavigate={() => setOpen(false)} />
        </nav>
      </div>
    </header>
  );
}
