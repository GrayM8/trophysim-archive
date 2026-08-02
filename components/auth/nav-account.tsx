"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, CircleUserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";

/** Desktop nav account control — sits right of the "Get a quote" CTA. */
export function NavAccount() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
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

  if (isPending) {
    return <span aria-hidden className="h-9 w-9" />;
  }

  if (!session) {
    return (
      <Link
        href="/login"
        className="inline-flex h-9 items-center gap-2 rounded-sm border border-border px-4 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
      >
        Sign in
      </Link>
    );
  }

  const firstName = session.user.name?.split(" ")[0] ?? "Account";

  async function handleSignOut() {
    setOpen(false);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border px-3 text-sm font-medium text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
      >
        <CircleUserRound className="size-4 text-gold" />
        {firstName}
        <ChevronDown
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-sm border border-border bg-popover py-1 shadow-lg">
          <MenuLink href="/account" onClick={() => setOpen(false)}>
            Account
          </MenuLink>
          {session.user.role === "admin" && (
            <MenuLink href="/admin" onClick={() => setOpen(false)}>
              Admin
            </MenuLink>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="block w-full px-4 py-2 text-left text-sm text-foreground/90 transition-colors hover:bg-gold/10 hover:text-gold"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

/** Mobile flyout row — mirrors the nav link styling. */
export function NavAccountMobile({ onNavigate }: { onNavigate: () => void }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return null;
  return (
    <Link
      href={session ? "/account" : "/login"}
      onClick={onNavigate}
      className="label-spaced rounded-sm px-3 py-3 text-foreground/80 hover:bg-muted hover:text-foreground"
    >
      {session ? "Account" : "Sign in"}
    </Link>
  );
}

function MenuLink({
  href,
  onClick,
  children,
}: {
  href: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block px-4 py-2 text-sm text-foreground/90 transition-colors hover:bg-gold/10 hover:text-gold"
    >
      {children}
    </Link>
  );
}
