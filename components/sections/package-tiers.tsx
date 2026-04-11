import { Check } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

const tiers = [
  {
    name: "Trophy Premium",
    summary: "Entry-level commercial install.",
    description:
      "Recognizable brands, reliable hardware, clean look. Ideal for gyms, offices, and casual venues that want a quality sim experience without a flagship price point.",
    bullets: [
      "Fanatec CSL DD 5Nm wheelbase",
      "Load-cell pedal set",
      "Single 34\u2033 curved ultrawide",
      "Playseat Formula cockpit frame",
      "Pre-tuned software profile per title",
    ],
  },
  {
    name: "Trophy Max",
    summary: "The commercial standard.",
    description:
      "Strong hardware across the board. Looks and feels premium to anyone who sits in it. Triple-screen geometry calibrated to driver eye position \u2014 built for corporate rec spaces, entertainment venues, and training facilities.",
    bullets: [
      "Fanatec DD+ / Moza R9 / Simagic Alpha Mini",
      "Clubsport V3 or equivalent pedals",
      "32\u2033 triple screens, geometry-correct",
      "Sim-Lab GT1 EVO or F-GT Elite frame",
      "Custom-tuned FFB curves per title",
    ],
    featured: true,
  },
  {
    name: "Trophy Ultra",
    summary: "Flagship spec.",
    description:
      "Best-in-class hardware in every slot. For high-end venues, automotive showrooms, and flagship installs where the rig is a centrepiece \u2014 not an afterthought.",
    bullets: [
      "Simagic Alpha U / Fanatec DD+ high torque",
      "Heusinkveld Sprint or Ultimate+ pedals",
      "Triple 32\u2033 1440p 165Hz matched set",
      "Sim-Lab P1-X aluminium profile cockpit",
      "Enterprise calibration + maintenance plan",
    ],
  },
];

export function PackageTiers() {
  return (
    <section className="border-b border-border/60 bg-secondary/30">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">Packages</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Three tiers. One standard.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Hard prices come with the quote — every build is configured to
            spec. Tiers exist as a starting point, not a ceiling.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {tiers.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <article
                className={
                  t.featured
                    ? "relative h-full rounded-2xl border-2 border-gold bg-card p-8 shadow-[0_0_0_4px_rgba(186,117,23,0.08)]"
                    : "relative h-full rounded-2xl border border-border/70 bg-card p-8"
                }
              >
                {t.featured && (
                  <span className="absolute -top-3 left-8 rounded-full bg-gold px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                    Most popular
                  </span>
                )}
                <h3 className="font-display text-3xl font-semibold tracking-tight">
                  {t.name}
                </h3>
                <p className="mt-1 text-sm font-medium text-gold">
                  {t.summary}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {t.description}
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {t.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-gold" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
