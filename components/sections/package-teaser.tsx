import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { tiers } from "@/lib/tiers";

export function PackageTeaser() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-ivory dark:bg-secondary/30">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[900px] -left-[900px] -z-10 hidden h-[1800px] w-[1800px] rounded-full dark:block dark:bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.14)_0%,rgba(250,247,239,0)_60%)]"
      />
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="flex max-w-2xl flex-col">
          <span className="label-spaced text-gold">Packages</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Pick a starting line.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Three guided tiers for clients who want a clear path. Every build
            is configured to spec — and a fully custom quote is one
            conversation away.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {tiers.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <article
                className={
                  t.popular
                    ? "relative h-full rounded-sm border-2 border-gold bg-card p-8 shadow-[0_0_0_4px_rgba(186,117,23,0.08)]"
                    : "relative h-full rounded-sm border border-border/70 bg-card p-8"
                }
              >
                {t.popular && (
                  <span className="absolute -top-3 left-8 inline-block -skew-x-12 bg-gold px-4 py-1">
                    <span className="block skew-x-12 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                      Most popular
                    </span>
                  </span>
                )}
                <h3 className="font-display text-3xl font-semibold tracking-tight">
                  {t.name}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t.summary}
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {t.shortBullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-gold" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex justify-end">
                  <Link
                    href="/contact"
                    className="group inline-flex items-center gap-1.5 text-sm font-medium text-gold underline decoration-gold/50 underline-offset-4 transition-colors hover:decoration-gold"
                  >
                    Build this
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2} className="mt-10 text-center">
          <p className="text-sm text-muted-foreground">
            Need something bespoke?{" "}
            <Link
              href="/contact"
              className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
            >
              Custom quotes available.
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
