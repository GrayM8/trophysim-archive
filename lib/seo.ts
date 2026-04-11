import type { FaqEntry } from "@/lib/faq";
import { site } from "@/lib/site";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || site.url;

/**
 * Build a canonical URL for a given route. Pass paths starting with `/`.
 * Use in page metadata: `alternates: { canonical: canonical("/services") }`.
 */
export function canonical(path: string): string {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${siteUrl}/#business`,
    name: site.name,
    legalName: site.legalName,
    url: siteUrl,
    logo: `${siteUrl}/icon`,
    image: `${siteUrl}/opengraph-image`,
    slogan: site.tagline,
    description: site.description,
    email: site.email.contact,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Austin",
      addressRegion: "TX",
      addressCountry: "US",
    },
    areaServed: {
      "@type": "State",
      name: "Texas",
    },
    sameAs: site.social.map((s) => s.href),
    priceRange: "$$$",
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: siteUrl,
    description: site.description,
  };
}

/**
 * FAQPage schema — emit alongside an FAQ section to make answers eligible
 * for rich-snippet display directly in Google search results.
 */
export function faqJsonLd(entries: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };
}

export function jsonLdScript(payload: object) {
  return {
    __html: JSON.stringify(payload),
  };
}
