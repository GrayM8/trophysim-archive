import type { FaqEntry } from "@/lib/faq";
import type { Founder } from "@/lib/founders";
import type { Tier } from "@/lib/tiers";
import type { ProductWithRefs } from "@/lib/configurator/queries";
import type { Offer } from "@/lib/db/schema";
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
    areaServed: [
      { "@type": "State", name: "Texas" },
      { "@type": "City", name: "Austin", containedInPlace: { "@type": "State", name: "Texas" } },
      { "@type": "City", name: "Houston", containedInPlace: { "@type": "State", name: "Texas" } },
      { "@type": "City", name: "Dallas", containedInPlace: { "@type": "State", name: "Texas" } },
      { "@type": "City", name: "Fort Worth", containedInPlace: { "@type": "State", name: "Texas" } },
      { "@type": "City", name: "San Antonio", containedInPlace: { "@type": "State", name: "Texas" } },
    ],
    serviceArea: {
      "@type": "GeoCircle",
      geoMidpoint: {
        "@type": "GeoCoordinates",
        latitude: 30.2672,
        longitude: -97.7431,
      },
      geoRadius: 400000,
      description:
        "Direct service across Texas. Travel-on-request for commercial multi-rig and enterprise installs nationwide.",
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
 * Person schema — one per founder. Each Person worksFor the Organization
 * (linked via @id) and references LinkedIn + personal site via sameAs,
 * which strengthens E-E-A-T signals for the business as a whole.
 */
export function personJsonLd(founder: Founder) {
  const sameAs = [founder.linkedin];
  if (founder.website) sameAs.push(founder.website);

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteUrl}/about#${founder.id}`,
    name: founder.name,
    jobTitle: founder.jobTitle,
    url: founder.website ?? founder.linkedin,
    image: `${siteUrl}/icon`,
    worksFor: { "@id": `${siteUrl}/#business` },
    sameAs,
    alumniOf: founder.alumniOf.map((org) => ({
      "@type": "Organization",
      name: org,
    })),
  };
}

/**
 * Service schema — one per offering tier. Each service references the
 * Organization via @id so Google links them all back to the same business.
 */
export function serviceJsonLd(tier: Tier) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: tier.name,
    description: tier.description,
    serviceType: "Sim racing installation",
    category: "Professional installation services",
    provider: { "@id": `${siteUrl}/#business` },
    areaServed: {
      "@type": "State",
      name: "Texas",
    },
    audience: {
      "@type": "BusinessAudience",
      audienceType: "Commercial venues, training facilities, hospitality",
    },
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

/**
 * Product schema for configurator catalog pages. Offers come from vendor
 * links when present, else the MSRP as a single manufacturer offer.
 */
export function productJsonLd(
  product: ProductWithRefs,
  offers: Offer[],
  rating?: { value: number; count: number },
): object {
  const url = canonical(
    `/parts/${product.categoryId}/${product.slug}`,
  );
  const offerList = offers.length
    ? offers.map((o) => ({
        "@type": "Offer",
        price: (o.priceCents / 100).toFixed(2),
        priceCurrency: "USD",
        availability: o.inStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        url: o.url,
        seller: { "@type": "Organization", name: o.vendor },
      }))
    : product.msrpCents
      ? [
          {
            "@type": "Offer",
            price: (product.msrpCents / 100).toFixed(2),
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url,
          },
        ]
      : [];

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(product.description ? { description: product.description } : {}),
    ...(product.imageUrl ? { image: product.imageUrl } : {}),
    brand: { "@type": "Brand", name: product.brand.name },
    category: product.category.name,
    url,
    ...(offerList.length ? { offers: offerList } : {}),
    ...(rating && rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.value.toFixed(1),
            reviewCount: rating.count,
            bestRating: "5",
            worstRating: "1",
          },
        }
      : {}),
  };
}

/**
 * ItemList schema for category (choose) pages — built from the same product
 * rows the visible table renders, so schema and content never drift.
 */
export function itemListJsonLd(
  name: string,
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: canonical(item.path),
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: canonical(item.path),
    })),
  };
}

export function jsonLdScript(payload: object) {
  return {
    __html: JSON.stringify(payload),
  };
}
