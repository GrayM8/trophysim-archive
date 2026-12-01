import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/sections/page-header";
import { canonical } from "@/lib/seo";
import { site } from "@/lib/site";

/**
 * ARCHIVE: the quote form is gone. TrophySim closed in November 2026 and the
 * site is a frozen demo, so /contact is a short closure note — deliberately
 * with no email address, form, or phone number (see lib/site.ts).
 */
export const metadata: Metadata = {
  title: "Contact",
  description: `${site.name} closed in ${site.archive.closedLabel} and is no longer taking projects.`,
  alternates: { canonical: canonical("/contact") },
  openGraph: {
    title: "Contact",
    description: `${site.name} closed in ${site.archive.closedLabel} and is no longer taking projects.`,
    url: canonical("/contact"),
  },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="We've closed our doors."
        intro={`${site.name} closed in ${site.archive.closedLabel} and is no longer taking projects or inquiries.`}
        backgroundImage="/lsr-hero2.webp"
      />

      <section className="border-b border-border/60">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <div className="space-y-5 rounded-sm border border-border/70 bg-card p-8">
            <span className="label-spaced text-gold">Thank you</span>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              This site is an archived demo.
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              Thank you to everyone who raced with us, specced a rig, or sent
              us a build. We&rsquo;re not accepting quotes, installs, or
              support requests, and there is no longer a way to reach the team
              through this site.
            </p>
            <p className="leading-relaxed text-muted-foreground">
              The rig configurator still works as a demo — parts, compatibility
              checks, and prices are frozen as of {site.archive.frozenAsOf}.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/builder"
                className="group inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
              >
                Try the configurator
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
              >
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
