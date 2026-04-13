import { Reveal } from "@/components/motion/reveal";

export function WhatWeDo() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <div className="rounded-sm border border-border/70 bg-card p-8 md:p-12">
            <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
              <span className="label-spaced text-gold">What we do</span>
              <div className="space-y-6 text-lg font-medium leading-relaxed text-foreground/90 md:text-xl">
                <p>
                  TrophySim is a turnkey sim racing partner. We consult with
                  you on the goal, source the right hardware for the budget,
                  deliver and install on-site, and calibrate every input until
                  the rig feels like a real car.
                </p>
                <p className="font-normal text-muted-foreground">
                  No flat-pack instructions. No pages of compatibility specs.
                  No guessing whether your wheelbase is mounted to the right
                  torque. Tell us what you want to drive — we handle the rest.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
