import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  description:
    "The page you were looking for doesn't exist or has been moved.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[900px] -left-[900px] -z-10 hidden h-[1800px] w-[1800px] rounded-full dark:block dark:bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.20)_0%,rgba(250,247,239,0)_60%)]"
      />

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-24 text-center md:py-32">
        <span className="label-spaced text-gold">Error 404</span>

        <h1 className="font-display text-5xl font-semibold leading-[0.95] tracking-tight md:text-7xl">
          Off the racing line.
        </h1>

        <p className="mx-auto max-w-xl text-lg text-muted-foreground md:text-xl">
          The page you were looking for doesn&rsquo;t exist, has been moved, or
          never made it past the pit lane. Get back to the racing line below.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Back to home
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/services"
            className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-sm border border-border px-8 text-base font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
          >
            <span className="relative">See what we build</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
