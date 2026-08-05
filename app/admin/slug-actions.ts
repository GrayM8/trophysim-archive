"use server";

import { headers } from "next/headers";
import { inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_ATTEMPTS = 50;

export type SlugCheckResult = { available: boolean; suggestion: string };

/**
 * Live slug availability check for the admin product form. Advisory only —
 * createProduct/updateProduct still enforce uniqueness on write. Returns
 * null (no info) when unauthorized, invalid, or on any failure.
 */
export async function checkSlug(
  slug: string,
  excludeProductId?: string,
): Promise<SlugCheckResult | null> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") return null;

    if (!KEBAB.test(slug) || slug.length > 200) return null;

    const candidates = [slug];
    for (let i = 2; i <= MAX_ATTEMPTS; i++) candidates.push(`${slug}-${i}`);

    const rows = await db
      .select({ id: schema.products.id, slug: schema.products.slug })
      .from(schema.products)
      .where(inArray(schema.products.slug, candidates));

    const taken = new Set(
      rows.filter((r) => r.id !== excludeProductId).map((r) => r.slug),
    );
    const suggestion = candidates.find((c) => !taken.has(c)) ?? slug;
    return { available: !taken.has(slug), suggestion };
  } catch (err) {
    console.error("[configurator-admin] slug check failed:", err);
    return null;
  }
}
