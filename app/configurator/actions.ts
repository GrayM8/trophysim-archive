"use server";

import { z } from "zod";
import { createBuild, getProductsByIds } from "@/lib/configurator/queries";

const saveBuildSchema = z.object({
  productIds: z.array(z.string().max(64)).min(1).max(40),
  name: z.string().trim().max(80).optional(),
  source: z.string().trim().max(64).optional(),
});

export type SaveBuildResult =
  | { ok: true; slug: string }
  | { ok: false; error: string };

export async function saveBuild(input: {
  productIds: string[];
  name?: string;
  source?: string;
}): Promise<SaveBuildResult> {
  const parsed = saveBuildSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "That build doesn't look right — try again." };
  }

  // Only persist ids that actually exist; an empty result means garbage input.
  const products = await getProductsByIds(parsed.data.productIds);
  if (products.length === 0) {
    return { ok: false, error: "No valid parts in this build." };
  }

  const build = await createBuild({
    items: products.map((p) => ({ productId: p.id, quantity: 1 })),
    name: parsed.data.name,
    source: parsed.data.source,
  });
  return { ok: true, slug: build.slug };
}
