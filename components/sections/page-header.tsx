import { Reveal } from "@/components/motion/reveal";

export function PageHeader({
  eyebrow,
  title,
  intro,
  backgroundImage,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  backgroundImage?: string;
}) {
  return (
    <section
      className={
        backgroundImage
          ? "relative isolate overflow-hidden border-b border-border/60 bg-carbon text-white"
          : "relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-background via-background to-secondary/40"
      }
    >
      {backgroundImage ? (
        <>
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat opacity-45 blur-[0.25px]"
            style={{ backgroundImage: `url(${backgroundImage})` }}
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-carbon/90 via-carbon/65 to-carbon/30" />
        </>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_at_top,_var(--color-gold)/12%_0%,_transparent_60%)]" />
      )}
      <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-6 py-20 md:py-28">
        <Reveal>
          <span className="label-spaced text-gold">{eyebrow}</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="font-display text-5xl font-semibold leading-tight tracking-tight md:text-6xl">
            {title}
          </h1>
        </Reveal>
        {intro && (
          <Reveal delay={0.1}>
            <p className="max-w-2xl text-lg text-muted-foreground md:text-xl">
              {intro}
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}
