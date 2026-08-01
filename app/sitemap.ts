import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
import { getActiveProducts, getCategories } from "@/lib/configurator/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes = ["", "/services", "/about", "/contact"].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  // Configurator catalog — degrade to static routes if the DB is unreachable
  // rather than failing the whole sitemap.
  try {
    const [categories, products] = await Promise.all([
      getCategories(),
      getActiveProducts(),
    ]);
    const configuratorRoutes = [
      {
        url: `${siteUrl}/configurator`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      },
      {
        url: `${siteUrl}/configurator/parts`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      },
      ...categories.map((c) => ({
        url: `${siteUrl}/configurator/parts/${c.id}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...products.map((p) => ({
        url: `${siteUrl}/configurator/parts/${p.categoryId}/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ];
    return [...staticRoutes, ...configuratorRoutes];
  } catch (err) {
    console.error("[sitemap] catalog unavailable:", err);
    return staticRoutes;
  }
}
