import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { getBuildsByUser } from "@/lib/configurator/queries";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const metadata: Metadata = {
  title: "Your account | TrophySim",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login?next=/account");

  const builds = await getBuildsByUser(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 md:py-20">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="label-spaced text-gold">Your account</span>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
            {session.user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {session.user.email}
          </p>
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

      <section className="mt-12">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Your builds
        </h2>
        {builds.length === 0 ? (
          <div className="mt-4 rounded-sm border border-border/70 bg-card p-8">
            <p className="text-muted-foreground">
              No saved builds yet — builds you save while signed in land here.
            </p>
            <Link
              href="/builder"
              className="group mt-5 inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
            >
              Start a build
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
            {builds.map((build) => (
              <li key={build.id}>
                <Link
                  href={`/builds/${build.slug}`}
                  className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-gold/5"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium hover:text-gold">
                      {build.name ?? `Build ${build.slug}`}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {build.items.length} part{build.items.length === 1 ? "" : "s"} ·{" "}
                      {build.createdAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-12 text-xs text-muted-foreground/70">
        Coming soon: upload your finished rig with photos, comment on builds,
        and review parts.
      </p>
    </main>
  );
}
