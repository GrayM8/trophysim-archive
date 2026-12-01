import type { MetadataRoute } from "next";

/**
 * ARCHIVE: the site is a frozen demo and must stay out of search indexes —
 * disallow everything, advertise no sitemap. (Every page also carries a
 * noindex robots meta from the root layout.)
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: "/",
      },
    ],
  };
}
