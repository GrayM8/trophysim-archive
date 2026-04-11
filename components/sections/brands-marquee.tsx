import { BrandLogo, type BrandEntry } from "@/components/brand/brand-logo";

const brands: BrandEntry[] = [
  { name: "Fanatec", file: "fanatec.svg" },
  { name: "MOZA Racing", file: "moza.svg" },
  { name: "Simagic", file: "simagic.svg" },
  { name: "Asetek SimSports", file: "asetek.svg" },
  { name: "Heusinkveld", file: "heusinkveld.svg" },
  { name: "Simucube", file: "simucube.svg" },
  { name: "Sim-Lab", file: "sim-lab.svg" },
  { name: "Trak Racer", file: "trak-racer.svg" },
  { name: "Cube Controls", file: "cube-controls.svg" },
  { name: "VRS DirectForce", file: "vrs.svg" },
  { name: "Ascher Racing", file: "ascher.svg" },
  { name: "GSI Cockpits", file: "gsi.svg" },
];

export function BrandsMarquee() {
  return (
    <section
      aria-labelledby="brands-heading"
      className="border-y border-border/60 bg-background py-6"
    >
      <div className="mx-auto max-w-6xl px-6 text-center">
        <h2
          id="brands-heading"
          className="label-spaced text-muted-foreground"
        >
          Equipped with brands you trust
        </h2>
      </div>

      <div className="group relative mt-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]">
        <div className="flex w-max animate-marquee items-center gap-16 pr-16 [animation-duration:120s] group-hover:[animation-play-state:paused]">
          {[...brands, ...brands].map((b, i) => (
            <span
              key={`${b.name}-${i}`}
              aria-hidden={i >= brands.length}
              className="text-muted-foreground/70 transition-colors hover:text-gold"
            >
              <BrandLogo name={b.name} file={b.file} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
