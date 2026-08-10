"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ChevronDown,
  Flag,
  Handshake,
  Images,
  LayoutDashboard,
  Package,
  Plus,
  ShieldCheck,
  Tag,
} from "lucide-react";
import type { Category } from "@/lib/db/schema";
import { CATEGORY_ICONS } from "@/components/configurator/product-thumb";
import { SignOutButton } from "@/components/admin/sign-out-button";

/** Slim sticky admin bar — same aesthetic as the configurator sub-nav. */
export function AdminBar({
  email,
  categories,
}: {
  email: string;
  categories: Category[];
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

  const tabClass = (active: boolean) =>
    `inline-flex h-full items-center gap-1.5 border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
      active
        ? "border-gold text-gold"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  const dashboardActive = pathname.startsWith("/admin/dashboard");
  const affiliatesActive = pathname.startsWith("/admin/affiliates");
  const catalogActive =
    pathname === "/admin" ||
    (pathname.startsWith("/admin/products") &&
      !pathname.startsWith("/admin/products/new"));
  const newActive = pathname.startsWith("/admin/products/new");
  const brandsActive = pathname.startsWith("/admin/brands");
  const guidesActive = pathname.startsWith("/admin/guides");
  const galleryActive = pathname.startsWith("/admin/builds");
  const reportsActive = pathname.startsWith("/admin/reports");

  return (
    <div
      ref={wrapRef}
      className="sticky top-16 z-30 border-b border-border/60 bg-background/95 backdrop-blur"
    >
      <div className="mx-auto flex h-11 w-full max-w-6xl items-center gap-3 md:gap-6 px-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold">
          <ShieldCheck className="size-5 md:size-3.5" />
          <span className="sr-only md:not-sr-only">Admin</span>
        </span>

        <Link
          href="/admin/dashboard"
          aria-label="Dashboard"
          className={tabClass(dashboardActive)}
        >
          <LayoutDashboard className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Dashboard</span>
        </Link>

        <Link
          href="/admin"
          aria-label="Catalog"
          className={tabClass(catalogActive)}
        >
          <Package className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Catalog</span>
        </Link>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="New Product"
          className={tabClass(newActive)}
        >
          <Plus className="size-5 md:size-3.5" />
          <span className="hidden md:inline">New Product</span>
          <ChevronDown
            className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        <Link
          href="/admin/brands"
          aria-label="Brands"
          className={tabClass(brandsActive)}
        >
          <Tag className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Brands</span>
        </Link>
        <Link
          href="/admin/guides"
          aria-label="Guides"
          className={tabClass(guidesActive)}
        >
          <BookOpen className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Guides</span>
        </Link>
        <Link
          href="/admin/builds"
          aria-label="Gallery"
          className={tabClass(galleryActive)}
        >
          <Images className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Gallery</span>
        </Link>
        <Link
          href="/admin/affiliates"
          aria-label="Affiliates"
          className={tabClass(affiliatesActive)}
        >
          <Handshake className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Affiliates</span>
        </Link>
        <Link
          href="/admin/reports"
          aria-label="Reports"
          className={tabClass(reportsActive)}
        >
          <Flag className="size-5 md:size-3.5" />
          <span className="hidden md:inline">Reports</span>
        </Link>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {email}
          </span>
          <SignOutButton />
        </div>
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
            <div className="mx-auto grid max-h-[70svh] w-full max-w-6xl grid-cols-3 gap-2 overflow-y-auto px-6 py-4 sm:grid-cols-4 lg:max-h-none lg:grid-cols-6 lg:overflow-y-visible">
              {categories.map((category) => {
                const Icon = CATEGORY_ICONS[category.id] ?? Package;
                return (
                  <Link
                    key={category.id}
                    href={`/admin/products/new?category=${category.id}`}
                    onClick={() => setOpen(false)}
                    className="group rounded-sm border border-border/60 bg-card p-2.5 transition-colors hover:border-gold/60"
                  >
                    <span className="relative flex h-12 items-center justify-center overflow-hidden rounded-sm bg-muted/50 text-muted-foreground/50">
                      {category.imageUrl ? (
                        <Image
                          src={category.imageUrl}
                          alt=""
                          fill
                          sizes="160px"
                          className="object-cover"
                        />
                      ) : (
                        <Icon className="size-5" />
                      )}
                    </span>
                    <span className="mt-1.5 block truncate text-xs font-medium group-hover:text-gold">
                      + {category.singular}
                    </span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
