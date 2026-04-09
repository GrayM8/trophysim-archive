import { Hero } from "@/components/sections/hero";
import { BrandsMarquee } from "@/components/sections/brands-marquee";
import { WhatWeDo } from "@/components/sections/what-we-do";
import { Audiences } from "@/components/sections/audiences";
import { HowItWorks } from "@/components/sections/how-it-works";
import { PackageTeaser } from "@/components/sections/package-teaser";
import { Differentiators } from "@/components/sections/differentiators";
import { CtaBand } from "@/components/sections/cta-band";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WhatWeDo />
      <Audiences />
      <HowItWorks />
      <PackageTeaser />
      <Differentiators />
      <CtaBand />
      <BrandsMarquee />
    </>
  );
}
