"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { Category } from "@/lib/db/schema";

/**
 * Configurator section tabs, rendered just below the main nav on every
 * /configurator route except admin + login.
 */
export function ConfiguratorSubnav({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (
    pathname.startsWith("/configurator/admin") ||
    pathname.startsWith("/configurator/login")
  ) {
    return null;
  }

  const builderActive =
    pathname === "/configurator" ||
    pathname.startsWith("/configurator/build") ||
    pathname.startsWith("/configurator/choose");
  const productsActive = pathname.startsWith("/configurator/parts");

  return (
    <div className="sticky top-16 z-30 border-b border-border/60 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-11 w-full max-w-6xl items-center gap-6 px-6">
        <Link
          href="/configurator"
          className={`inline-flex h-full items-center border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
            builderActive
              ? "border-gold text-gold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Builder
        </Link>

        <div ref={menuRef} className="relative h-full">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={`inline-flex h-full items-center gap-1 border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
              productsActive
                ? "border-gold text-gold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Products
            <ChevronDown
              className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>

          {open && (
            <div className="absolute left-0 top-full z-40 mt-px w-56 rounded-sm border border-border bg-popover py-1 shadow-lg">
              <Link
                href="/configurator/parts"
                onClick={() => setOpen(false)}
                className="block px-4 py-2 text-sm text-foreground/90 transition-colors hover:bg-gold/10 hover:text-gold"
              >
                All parts
              </Link>
              <div className="my-1 border-t border-border/60" />
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/configurator/parts/${c.id}`}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-2 text-sm text-foreground/90 transition-colors hover:bg-gold/10 hover:text-gold"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
