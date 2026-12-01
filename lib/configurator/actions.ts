"use server";

/**
 * Server actions — ARCHIVE EDITION. The archived demo is read-only: saving,
 * publishing, comments, votes, reviews, reports and price alerts were all
 * removed. The one survivor is a pure read the product pages' "Does this fit
 * your build?" widget needs, answered from the JSON snapshot.
 */
import { z } from "zod";
import {
  getProductsByIds,
  type ProductWithRefs,
} from "@/lib/configurator/queries";

const idListSchema = z.array(z.string().max(64)).max(40);

/**
 * Resolve build ids (from the client's localStorage) to full products so
 * client widgets can run the compatibility engine against static pages.
 */
export async function fetchBuildProducts(
  ids: string[],
): Promise<ProductWithRefs[]> {
  const parsed = idListSchema.safeParse(ids);
  if (!parsed.success) return [];
  return getProductsByIds(parsed.data);
}
