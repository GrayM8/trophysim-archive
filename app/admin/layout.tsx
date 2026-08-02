import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/admin/sign-out-button";

export const metadata: Metadata = {
  title: "Configurator Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const navLinkClasses =
  "text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:text-gold";

export default async function ConfiguratorAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    redirect("/login?next=/admin");
  }

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-border/70 pb-6">
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            Configurator Admin
          </h1>
          <nav className="flex items-center gap-6">
            <Link href="/admin" className={navLinkClasses}>
              Products
            </Link>
            <Link href="/admin/brands" className={navLinkClasses}>
              Brands
            </Link>
            <Link href="/admin/guides" className={navLinkClasses}>
              Guides
            </Link>
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm text-muted-foreground">{session.user.email}</span>
          <SignOutButton />
        </div>
      </header>
      <div className="py-10">{children}</div>
    </div>
  );
}
