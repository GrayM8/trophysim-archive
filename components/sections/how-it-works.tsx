import { Reveal } from "@/components/motion/reveal";

const steps = [
  {
    n: "01",
    title: "Consult",
    body: "We start with a conversation — your driving goals, your space, your budget, your timeline. You leave with a clear recommendation, not a parts list.",
  },
  {
    n: "02",
    title: "Source & build",
    body: "We procure every component, manage the lead times, and assemble the rig to spec. You don't chase invoices, ship returns, or wonder which firmware version to flash.",
  },
  {
    n: "03",
    title: "Install & calibrate",
    body: "We arrive, we set up, and we tune the entire system in your space. Pedal travel, force feedback, FOV, triple-screen geometry — dialed in until it feels right.",
  },
];

export function HowItWorks() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">How it works</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Three steps. End to end.
          </h2>
        </Reveal>

        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.08}>
              <li className="relative h-full rounded-2xl border border-border/70 bg-card p-8">
                <span className="font-display text-5xl font-semibold text-gold/80">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight">
                  {s.title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
