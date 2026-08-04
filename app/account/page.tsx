import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight, AtSign, Bell, Package } from "lucide-react";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { getBuildsByUser } from "@/lib/configurator/queries";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { UsernameForm } from "@/components/account/username-form";
import { BuildActions } from "@/components/account/build-actions";
import { CtaBand } from "@/components/sections/cta-band";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login?next=/account");

  const [builds, me] = await Promise.all([
    getBuildsByUser(session.user.id),
    db.query.user.findFirst({
      where: eq(schema.user.id, session.user.id),
      columns: { username: true },
    }),
  ]);

  return (
    <>
    <main className="mx-auto w-full max-w-3xl px-6 py-12 md:py-16">
      {/* Identity header */}
      <div className="rounded-sm border border-border/70 bg-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span
              aria-hidden
              className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-gold/10 font-display text-2xl font-semibold text-gold"
            >
              {session.user.name?.charAt(0).toUpperCase() ?? "?"}
            </span>
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
                {session.user.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                {session.user.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {session.user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex h-10 items-center rounded-sm border border-gold/50 px-5 text-sm font-medium uppercase tracking-[0.12em] text-gold transition-colors hover:bg-gold hover:text-white"
              >
                Admin
              </Link>
            )}
            <SignOutButton />
          </div>
        </div>
      </div>

      {/* Public profile */}
      <section className="mt-6 rounded-sm border border-border/70 bg-card p-6 md:p-8">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
          <AtSign className="size-4 text-gold" />
          Public profile
        </h2>
        <div className="mt-4">
          <UsernameForm current={me?.username ?? null} />
        </div>
      </section>

      {/* Builds */}
      <section className="mt-6 rounded-sm border border-border/70 bg-card p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
            <Package className="size-4 text-gold" />
            Your builds
            <span className="text-sm font-normal text-muted-foreground">
              {builds.length}
            </span>
          </h2>
          <Link
            href="/builder"
            className="group inline-flex h-9 items-center gap-2 rounded-sm border border-gold bg-gold px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            New build
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {builds.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No saved builds yet — builds you save while signed in land here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border/40 rounded-sm border border-border/60">
            {builds.map((build) => (
              <li
                key={build.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <Link
                  href={`/builds/${build.slug}`}
                  className="group min-w-0 flex-1"
                >
                  <span className="block truncate text-sm font-medium group-hover:text-gold">
                    {build.name ?? `Build ${build.slug}`}
                    {build.publishedAt && (
                      <span className="ml-2 rounded-sm border border-gold/50 bg-gold/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-gold">
                        Published
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {build.items.length} part{build.items.length === 1 ? "" : "s"} ·{" "}
                    {build.createdAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </Link>
                <BuildActions slug={build.slug} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Price watches */}
      <section className="mt-6 rounded-sm border border-border/70 bg-card p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
              <Bell className="size-4 text-gold" />
              Price watches
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Parts you&rsquo;re watching, current prices against your targets,
              and the history behind them — all on the Watchlist page.
            </p>
          </div>
          <Link
            href="/watchlist"
            className="group inline-flex h-9 items-center gap-2 rounded-sm border border-border px-4 text-xs font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
          >
            Open watchlist
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

    </main>
    <CtaBand
      eyebrow="White glove available"
      heading="Any of these builds, built for real."
      body="Pick a saved build and we'll source every part, assemble it on-site, and calibrate it until it drives right. Quotes land within 24 hours."
      ctaLabel="Get it built"
      ctaHref="/contact?source=cta-account"
    />
    </>
  );
}
