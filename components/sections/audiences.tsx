import { Trophy, Building2 } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

const audiences = [
  {
    icon: Trophy,
    label: "Individual enthusiasts",
    title: "For drivers chasing their personal best.",
    body: "Whether you're stepping up from a console wheel or building the dream cockpit you've sketched for years, we'll help you spend smart and skip the trial-and-error. You drive. We engineer.",
  },
  {
    icon: Building2,
    label: "Commercial & enterprise",
    title: "For gyms, venues, corporate spaces, and operators.",
    body: "Multi-rig installs for gyms, corporate rec rooms, entertainment venues, and hospitality spaces. We deliver consistent, professional builds at any scale, and we maintain them long after launch day.",
  },
];

export function Audiences() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-ivory dark:bg-secondary/30">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[900px] -right-[900px] -z-10 hidden h-[1800px] w-[1800px] rounded-full dark:block dark:bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.14)_0%,rgba(250,247,239,0)_60%)]"
      />
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">Who we serve</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Two audiences. One standard.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {audiences.map((a, i) => (
            <Reveal key={a.label} delay={i * 0.08}>
              <article className="group relative h-full rounded-sm border border-border/70 bg-card p-8 transition-colors hover:border-gold/60">
                <div className="mb-5 flex size-12 items-center justify-center rounded-full bg-gold/10 text-gold">
                  <a.icon className="size-6" />
                </div>
                <span className="label-spaced text-muted-foreground">
                  {a.label}
                </span>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight">
                  {a.title}
                </h3>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  {a.body}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
