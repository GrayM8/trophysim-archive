import { Reveal } from "@/components/motion/reveal";

const steps = [
  {
    n: "01",
    title: "Discovery call",
    body: "30 minutes. We talk goals, space, budget, and timeline. By the end, you know whether TrophySim is the right fit — and we know what to scope.",
  },
  {
    n: "02",
    title: "Proposal & quote",
    body: "Within 48 hours we send a written proposal: components, rig configuration, install plan, total cost, payment schedule, lead time.",
  },
  {
    n: "03",
    title: "Procurement",
    body: "On approval, we order. We track every component, manage backorders, and stage hardware ahead of install day.",
  },
  {
    n: "04",
    title: "On-site install",
    body: "We arrive with everything. Mechanical build, cable runs, mounting, PC setup, and base calibration — all in one visit.",
  },
  {
    n: "05",
    title: "Calibration & handover",
    body: "We run you through the rig, hand off documentation, and tune settings for the titles you actually want to drive.",
  },
  {
    n: "06",
    title: "Follow-up",
    body: "We check in after 30 days. Anything off? We fix it. Want to expand later? We're already familiar with your setup.",
  },
];

export function ProcessDetail() {
  return (
    <section className="border-b border-border/60 bg-ivory dark:bg-secondary/30">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">Process</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            From first call to follow-up.
          </h2>
        </Reveal>

        <ol className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={(i % 3) * 0.06} as="li">
              <div className="h-full rounded-sm border border-border/70 bg-card p-7">
                <span className="font-display text-4xl font-semibold text-gold/80">
                  {s.n}
                </span>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-tight">
                  {s.title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
