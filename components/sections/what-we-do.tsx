import { Gauge, ShieldCheck, Wrench } from "lucide-react";

const commitments = [
  {
    icon: Gauge,
    title: "Specified for the driver",
    body: "Wheelbase, pedals, display geometry, cockpit, and accessories matched to the way the rig will be used.",
  },
  {
    icon: Wrench,
    title: "Installed as a system",
    body: "Assembly, wiring, mounting, software setup, firmware, and ergonomics handled in one visit.",
  },
  {
    icon: ShieldCheck,
    title: "Tuned before handover",
    body: "Force feedback, pedal travel, field of view, and profile settings checked before we call it done.",
  },
];

export function WhatWeDo() {
  return (
    <section className="border-b border-border/60 bg-background">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
        <div className="grid gap-10 md:grid-cols-[0.82fr_1.18fr] md:items-end">
          <div>
            <span className="label-spaced text-gold">What we do</span>
            <h2 className="mt-4 max-w-xl font-display text-4xl font-semibold tracking-tight md:text-5xl">
              A complete build partner, not a parts list.
            </h2>
          </div>
          <div className="space-y-5 text-lg leading-relaxed text-muted-foreground md:text-xl">
            <p className="font-medium text-foreground/90">
              TrophySim is a turnkey sim racing partner. We translate the goal,
              budget, space, and timeline into a rig that arrives ready to use.
            </p>
            <p>
              No flat-pack instructions. No compatibility chase. No guessing
              whether the wheelbase, pedals, screens, and software are talking
              to each other correctly.
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {commitments.map((item) => (
            <article
              key={item.title}
              className="h-full rounded-sm border border-border/70 bg-card p-6 transition-colors hover:border-gold/60"
            >
              <div className="mb-5 flex size-11 items-center justify-center rounded-sm bg-gold/10 text-gold">
                <item.icon className="size-5" />
              </div>
              <h3 className="font-display text-xl font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
