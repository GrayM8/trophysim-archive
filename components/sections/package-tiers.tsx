import { Check } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

const tiers = [
  {
    name: "Contender",
    summary: "Your first serious rig.",
    description:
      "A real entry into sim racing. Direct-drive feel, accurate pedals, and a clean install on a single high-quality screen — sized to win you back the hours you'd spend researching this yourself.",
    bullets: [
      "Direct-drive wheelbase (entry tier)",
      "Load-cell pedal set",
      "Aluminum profile rig & seat",
      "Single ultrawide or 32\" panel",
      "Pre-tuned software profile per title",
    ],
  },
  {
    name: "Podium",
    summary: "Race-school grade.",
    description:
      "The configuration we'd build for ourselves. High-torque DD, premium pedals, and triple-screen geometry calibrated to driver eye position. Strong enough for daily training, polished enough for hospitality.",
    bullets: [
      "Mid-range DD wheelbase + premium wheel",
      "Hydraulic or high-spec load-cell pedals",
      "Sequential or H-pattern shifter & handbrake",
      "Triple 32\"–34\" screens, geometry-correct",
      "Custom-tuned FFB curves per title",
    ],
    featured: true,
  },
  {
    name: "Championship",
    summary: "Pro paddock spec.",
    description:
      "What enterprise programs and serious drivers expect. Top-tier DD, motion-ready cockpit, professional calibration, and an SLA for ongoing maintenance.",
    bullets: [
      "Top-tier direct-drive wheelbase",
      "Professional pedal set + accessories",
      "Motion platform ready (optional install)",
      "Triple-screen or curved hi-res setup",
      "Enterprise calibration & maintenance plan",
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
