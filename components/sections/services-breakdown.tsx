import {
  Compass,
  PackageSearch,
  Truck,
  Wrench,
  Gauge,
  LifeBuoy,
} from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

const items = [
  {
    icon: Compass,
    title: "Consultation",
    body: "We learn what you want to drive, where you'll drive it, and what you've already got. You walk away with a recommendation, not a sales pitch.",
  },
  {
    icon: PackageSearch,
    title: "Hardware sourcing",
    body: "We procure every component — wheelbase, wheel, pedals, shifter, rig, monitors, audio, PC — across vendors. You get one invoice and one contact.",
  },
  {
    icon: Truck,
    title: "Delivery",
    body: "Coordinated shipping and on-site receiving. We track every box and stage everything before install day so nothing slips.",
  },
  {
    icon: Wrench,
    title: "Installation",
    body: "Mechanical assembly, cable management, monitor mounting, PC build, software setup. Done by us, on-site, in your space.",
  },
  {
    icon: Gauge,
    title: "Calibration",
    body: "Pedal travel, brake pressure, force-feedback strength, FFB curves, FOV math, triple-screen geometry, audio levels — verified, not eyeballed.",
  },
  {
    icon: LifeBuoy,
    title: "Post-install support",
    body: "Tuning passes, firmware updates, hardware swaps, expansion projects. You're not on your own once we leave.",
  },
];

export function ServicesBreakdown() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">What&rsquo;s included</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Six steps. One signature.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Every TrophySim engagement covers the entire arc — from the first
            call to the final calibration pass.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.title} delay={(i % 3) * 0.06}>
              <div className="h-full rounded-2xl border border-border/70 bg-card p-7">
                <div className="inline-flex size-12 items-center justify-center rounded-full bg-gold/10 text-gold">
                  <it.icon className="size-6" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">
                  {it.title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                  {it.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
