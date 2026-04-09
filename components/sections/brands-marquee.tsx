const brands = [
  "Fanatec",
  "MOZA Racing",
  "Simagic",
  "Asetek SimSports",
  "Heusinkveld",
  "Simucube",
  "Sim-Lab",
  "Trak Racer",
  "Cube Controls",
  "VRS DirectForce",
  "Ascher Racing",
  "GSI Cockpits",
];

export function BrandsMarquee() {
  return (
    <section
      aria-labelledby="brands-heading"
      className="border-y border-border/60 bg-secondary/40 py-10"
    >
      <div className="mx-auto max-w-6xl px-6">
        <h2
          id="brands-heading"
          className="label-spaced text-center text-muted-foreground"
        >
          Brands we build with
        </h2>
      </div>

      <div className="group relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]">
        <div className="flex w-max animate-marquee gap-16 pr-16 group-hover:[animation-play-state:paused]">
          {[...brands, ...brands].map((b, i) => (
            <span
              key={`${b}-${i}`}
              aria-hidden={i >= brands.length}
              className="font-display text-2xl font-semibold uppercase tracking-[0.18em] text-muted-foreground/70 transition-colors hover:text-gold whitespace-nowrap"
            >
              {b}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
