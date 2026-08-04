"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Package, ShieldCheck, Tag } from "lucide-react";
import { SignOutButton } from "@/components/admin/sign-out-button";

/** Slim sticky admin bar — same aesthetic as the configurator sub-nav. */
export function AdminBar({ email }: { email: string }) {
  const pathname = usePathname();
  const tabClass = (active: boolean) =>
    `inline-flex h-full items-center gap-1.5 border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
      active
        ? "border-gold text-gold"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  const productsActive =
    pathname === "/admin" || pathname.startsWith("/admin/products");
  const brandsActive = pathname.startsWith("/admin/brands");
  const guidesActive = pathname.startsWith("/admin/guides");

  return (
    <div className="sticky top-16 z-30 border-b border-border/60 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-11 w-full max-w-6xl items-center gap-6 px-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold">
          <ShieldCheck className="size-3.5" />
          Admin
        </span>

        <Link href="/admin" className={tabClass(productsActive)}>
          <Package className="size-3.5" />
          Products
        </Link>
        <Link href="/admin/brands" className={tabClass(brandsActive)}>
          <Tag className="size-3.5" />
          Brands
        </Link>
        <Link href="/admin/guides" className={tabClass(guidesActive)}>
          <BookOpen className="size-3.5" />
          Guides
        </Link>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {email}
          </span>
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
