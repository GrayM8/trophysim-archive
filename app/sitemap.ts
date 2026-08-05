import type { MetadataRoute } from "next";
import { canonical, siteUrl } from "@/lib/seo";
import {
  getActiveProducts,
  getCategories,
  getPublishedBuildSlugs,
  getPublishedGuides,
} from "@/lib/configurator/queries";

// Re-generate at most hourly so catalog/gallery changes surface without a
// redeploy — mirrors the revalidate pattern on the DB-backed pages.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // Routes that exist regardless of the catalog. Noindex routes (/showcase,
  // /compare, /u/*, auth, /account, /admin) are deliberately absent.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "monthly", priority: 1 },
    ...["/services", "/about", "/contact"].map((path) => ({
      url: canonical(path),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: canonical("/privacy"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: canonical("/terms"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: canonical("/builder"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      // All-parts catalog index (app/(configurator)/parts/page.tsx).
      url: canonical("/parts"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: canonical("/guides"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: canonical("/builds"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.6,
    },
  ];

  // Configurator catalog — degrade to static routes if the DB is unreachable
  // rather than failing the whole sitemap.
  try {
    const [categories, products, guides, builds] = await Promise.all([
      getCategories(),
      getActiveProducts(),
      getPublishedGuides(),
      getPublishedBuildSlugs(),
    ]);

    // Freshest product update per category doubles as that category page's
    // lastModified — the choose table renders from those same rows.
    const categoryTouched = new Map<string, Date>();
    for (const p of products) {
      const prev = categoryTouched.get(p.categoryId);
      if (!prev || p.updatedAt > prev) {
        categoryTouched.set(p.categoryId, p.updatedAt);
      }
    }

    return [
      ...staticRoutes,
      ...categories.map((c) => ({
        url: canonical(`/parts/${c.id}`),
        lastModified: categoryTouched.get(c.id) ?? now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...products.map((p) => ({
        url: canonical(`/parts/${p.categoryId}/${p.slug}`),
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
      ...guides.map((g) => ({
        url: canonical(`/guides/${g.slug}`),
        lastModified: g.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      // Published community builds only — unpublished share links are noindex.
      ...builds.map((b) => ({
        url: canonical(`/builds/${b.slug}`),
        lastModified: b.publishedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
    ];
  } catch (err) {
    console.error("[sitemap] catalog unavailable:", err);
    return staticRoutes;
  }
}
