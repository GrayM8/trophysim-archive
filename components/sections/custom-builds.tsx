import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

export function CustomBuilds() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <div className="rounded-sm border border-border/70 border-b-gold border-b-2 bg-card p-10 md:p-14">
            <span className="label-spaced text-gold">Custom & enterprise</span>
            <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
              When the package isn&rsquo;t the point.
            </h2>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
              Multi-rig training facilities. Hospitality experiences.
              Race-school fleets. Bespoke cockpits with motion. We scope each
              engagement from scratch, deliver it as a single project, and
              maintain it on a schedule that fits your operation.
            </p>
            <div className="mt-8">
              <Link
                href="/contact"
                className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
              >
                <span className="md:hidden">Custom Quote</span>
                <span className="hidden md:inline">Start a custom quote</span>
                <ArrowRight className="ml-1 size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
