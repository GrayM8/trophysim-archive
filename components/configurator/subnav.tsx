"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  BookOpen,
  ChevronDown,
  LayoutGrid,
  List,
  Package,
  Trophy,
  Wrench,
} from "lucide-react";
import type { Category } from "@/lib/db/schema";
import { CATEGORY_ICONS } from "@/components/configurator/product-thumb";

/**
 * Configurator section tabs below the main nav (builder, parts, and shared
 * build routes — the (configurator) route group). "Products" opens a
 * full-width mega-menu of category tiles.
 */
export function ConfiguratorSubnav({
  categories,
  counts,
}: {
  categories: Category[];
  counts: Record<string, number>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const builderActive = pathname === "/builder";
  const productsActive = pathname.startsWith("/parts");
  const guidesActive = pathname.startsWith("/guides");
  const buildsActive = pathname.startsWith("/builds");
  const watchlistActive = pathname.startsWith("/watchlist");
  const tabClass = (active: boolean) =>
    `inline-flex h-full items-center border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
      active
        ? "border-gold text-gold"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div
      ref={wrapRef}
      className="sticky top-16 z-30 border-b border-border/60 bg-background/95 backdrop-blur"
    >
      <div className="mx-auto flex h-11 w-full max-w-6xl items-center gap-5 md:gap-6 px-6">
        <Link
          href="/builder"
          aria-label="Builder"
          className={`${tabClass(builderActive)} gap-1.5`}
        >
          <Wrench className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Builder</span>
        </Link>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Products"
          className={`inline-flex h-full items-center gap-1 border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
            productsActive
              ? "border-gold text-gold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <LayoutGrid className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Products</span>
          <ChevronDown
            className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        <Link
          href="/guides"
          aria-label="Guides"
          className={`${tabClass(guidesActive)} gap-1.5`}
        >
          <BookOpen className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Guides</span>
        </Link>
        <Link
          href="/builds"
          aria-label="Completed Builds"
          className={`${tabClass(buildsActive)} gap-1.5`}
        >
          <Trophy className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Completed Builds</span>
        </Link>
        <Link
          href="/watchlist"
          aria-label="Watchlist"
          className={`${tabClass(watchlistActive)} gap-1.5`}
        >
          <Bell className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Watchlist</span>
        </Link>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 top-full overflow-hidden border-b border-border bg-popover shadow-lg"
          >
            <div className="mx-auto max-h-[70svh] w-full max-w-6xl overflow-y-auto px-6 py-4 lg:max-h-none lg:overflow-y-visible">
            <Link
              href="/parts"
              onClick={() => setOpen(false)}
              className="group flex items-center justify-between gap-3 rounded-sm border border-border/60 bg-card px-4 py-2.5 transition-colors hover:border-gold/60"
            >
              <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors group-hover:text-gold">
                <List className="size-3.5" />
                All parts
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors group-hover:text-gold">
                Browse the full catalog
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => {
              const Icon = CATEGORY_ICONS[category.id] ?? Package;
              return (
                <Link
                  key={category.id}
                  href={`/parts/${category.id}`}
                  onClick={() => setOpen(false)}
                  className="group rounded-sm border border-border/60 bg-card p-3 transition-colors hover:border-gold/60"
                >
                  <span className="relative flex h-16 items-center justify-center overflow-hidden rounded-sm bg-muted/50 text-muted-foreground/50">
                    {category.imageUrl ? (
                      <Image
                        src={category.imageUrl}
                        alt=""
                        fill
                        sizes="200px"
                        className="object-cover"
                      />
                    ) : (
                      <Icon className="size-7" />
                    )}
                  </span>
                  <span className="mt-2 block text-sm font-medium group-hover:text-gold">
                    {category.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {counts[category.id] ?? 0} products
                  </span>
                </Link>
              );
            })}
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
