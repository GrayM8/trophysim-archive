import type { Metadata } from "next";
import { faqs } from "@/lib/faq";
import { canonical, faqJsonLd, jsonLdScript, serviceJsonLd } from "@/lib/seo";
import { tiers } from "@/lib/tiers";
import { PageHeader } from "@/components/sections/page-header";
import { ServicesBreakdown } from "@/components/sections/services-breakdown";
import { PackageTiers } from "@/components/sections/package-tiers";
import { CustomBuilds } from "@/components/sections/custom-builds";
import { ProcessDetail } from "@/components/sections/process-detail";
import { Faq } from "@/components/sections/faq";
import { CtaBand } from "@/components/sections/cta-band";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Turnkey sim racing builds — consultation, sourcing, delivery, installation, calibration, and post-install support.",
  alternates: { canonical: canonical("/services") },
  openGraph: {
    title: "Services",
    description:
      "Turnkey sim racing builds — consultation, sourcing, delivery, installation, calibration, and post-install support.",
    url: canonical("/services"),
  },
};

export default function ServicesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Services"
        title="Everything between the idea and the apex."
        backgroundImage="/lsr-hero.webp"
        intro="We design, source, install, and calibrate professional sim racing systems for individual drivers and enterprise clients. One contact, one quote, one rig dialed in to spec."
      />
      <ServicesBreakdown />
      <PackageTiers />
      <CustomBuilds />
      <ProcessDetail />
      <Faq />
      <CtaBand />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(faqJsonLd(faqs))}
      />
      {tiers.map((tier) => (
        <script
          key={tier.name}
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(serviceJsonLd(tier))}
        />
      ))}
    </>
  );
}
