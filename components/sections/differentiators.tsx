import { Wrench, Sparkles, ShieldCheck, Gauge } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

const items = [
  {
    icon: Sparkles,
    title: "White-glove from quote to handover.",
    body: "We're the only point of contact. Sourcing, scheduling, install, and post-launch tuning — handled.",
  },
  {
    icon: Gauge,
    title: "Calibrated to spec, not vibes.",
    body: "Every rig leaves with verified pedal travel, torque curves, FOV math, and brand-correct settings.",
  },
  {
    icon: Wrench,
    title: "End-to-end ownership.",
    body: "If something needs adjustment six months in, you call us — not a forum thread.",
  },
  {
    icon: ShieldCheck,
    title: "Built on real motorsport experience.",
    body: "Decades of combined enthusiast and competitive sim background sit behind every recommendation.",
  },
];

export function Differentiators() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">Why TrophySim</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Built like a race team. Run like one.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {items.map((it, i) => (
            <Reveal key={it.title} delay={i * 0.06}>
              <div className="flex h-full gap-5 rounded-2xl border border-border/70 bg-card p-7">
                <div className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
                  <it.icon className="size-6" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight">
                    {it.title}
                  </h3>
                  <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                    {it.body}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
