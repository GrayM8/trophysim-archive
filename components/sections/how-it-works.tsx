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
    body: "We procure every component, manage the lead times, and assemble the rig to spec. You don\u2019t chase invoices, ship returns, or wonder which firmware version to flash.",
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
        <div className="rounded-sm border border-border/70 bg-card p-8 md:p-12">
          <Reveal className="max-w-2xl">
            <span className="label-spaced text-gold">How it works</span>
            <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
              Three steps. End to end.
            </h2>
          </Reveal>

          <div className="relative mt-14">
            {/* Timeline rail — stops at the last node's center */}
            <div
              aria-hidden
              className="absolute left-[1.65rem] top-2 hidden w-px bg-border/80 md:block"
              style={{ height: "calc(100% - 5rem)" }}
            />

            <ol className="space-y-10 md:space-y-12">
              {steps.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.1} as="li">
                  <div className="relative flex gap-6 md:gap-10">
                    {/* Timeline node */}
                    <div className="relative z-10 flex shrink-0 flex-col items-center">
                      <div className="flex size-[3.3rem] items-center justify-center rounded-full border-2 border-gold/60 bg-card font-display text-lg font-semibold text-gold">
                        {s.n}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 pb-2">
                      <h3 className="font-display text-2xl font-bold tracking-tight">
                        {s.title}
                      </h3>
                      <p className="mt-2 max-w-xl text-base font-medium leading-relaxed text-muted-foreground">
                        {s.body}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
