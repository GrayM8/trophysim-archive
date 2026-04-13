import { Trophy, Building2 } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

const audiences = [
  {
    icon: Trophy,
    label: "Individual enthusiasts",
    title: "Why drivers choose us.",
    body: "Whether you\u2019re stepping up from a console wheel or building the dream cockpit you\u2019ve sketched for years, we\u2019ll help you spend smart and skip the trial-and-error. You drive. We engineer.",
  },
  {
    icon: Building2,
    label: "Commercial & enterprise",
    title: "Why your space needs one.",
    body: "Stand out from every other break room and rec space. Give members, employees, or guests something they actually talk about. A sim rig is a centrepiece that looks as good as it performs \u2014 and we handle everything so you don\u2019t need to become a sim racing expert.",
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
