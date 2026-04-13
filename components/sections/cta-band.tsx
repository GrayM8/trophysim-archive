import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

export function CtaBand() {
  return (
    <section className="relative isolate overflow-hidden bg-carbon text-white">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-45 blur-[0.25px]"
        style={{ backgroundImage: "url(/gal_04.jpeg)" }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-carbon/90 via-carbon/65 to-carbon/30" />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[900px] -right-[900px] -z-10 hidden h-[1800px] w-[1800px] rounded-full dark:block dark:bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.16)_0%,rgba(250,247,239,0)_60%)]"
      />
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-start gap-8 px-6 py-20 md:flex-row md:items-center md:justify-between md:py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">Ready when you are</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Tell us what you want to drive.
          </h2>
          <p className="mt-4 text-lg text-white/70">
            Quotes typically land within 24 hours. No commitment, no pressure
            — just a clear recommendation from people who&rsquo;ve built their
            share.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <Link
            href="/contact"
            className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Get a quote
            <ArrowRight className="ml-1 size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
