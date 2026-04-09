import { Reveal } from "@/components/motion/reveal";

export function WhatWeDo() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-24 md:grid-cols-[1fr_2fr]">
        <Reveal>
          <span className="label-spaced text-gold">What we do</span>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="space-y-6 text-lg leading-relaxed text-foreground/90 md:text-xl">
            <p>
              TrophySim is a turnkey sim racing partner. We consult with you on
              the goal, source the right hardware for the budget, deliver and
              install on-site, and calibrate every input until the rig feels
              like a real car.
            </p>
            <p className="text-muted-foreground">
              No flat-pack instructions. No pages of compatibility specs. No
              guessing whether your wheelbase is mounted to the right torque.
              Tell us what you want to drive — we handle the rest.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
