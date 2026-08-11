import type { Metadata } from "next";
import {
  breadcrumbJsonLd,
  canonical,
  jsonLdScript,
  ogImage,
} from "@/lib/seo";
import { getBuildBySlug, toCatalogProduct } from "@/lib/configurator/queries";
import {
  getCachedCatalog,
  getCachedCategories,
} from "@/lib/configurator/catalog-cache";
import { decodeListCode } from "@/lib/configurator/list-code";
import { BUILDER_INTRO } from "@/lib/configurator/category-copy";
import { Builder } from "@/components/configurator/builder";
import { CtaBand } from "@/components/sections/cta-band";

// Root layout template appends "| TrophySim".
const title = "Rig Configurator — Build Your Sim Racing Setup";
const description =
  "Pick a wheelbase, wheel, pedals, and cockpit — we check compatibility (including PlayStation and Xbox support) and price it live. Then have TrophySim build it for you.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: canonical("/builder") },
  openGraph: { ...ogImage, title, description, url: canonical("/builder") },
};

export default async function ConfiguratorPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string; load?: string; list?: string }>;
}) {
  const { add, load, list } = await searchParams;
  const [categories, fullProducts] = await Promise.all([
    getCachedCategories(),
    getCachedCatalog(),
  ]);
  // Slim rows for the client boundary — drops descriptions and the joined
  // category/brand objects (specFields jsonb was serialized once per row).
  const products = fullProducts.map(toCatalogProduct);

  let initialProductIds: string[] | undefined;
  if (load) {
    const shared = await getBuildBySlug(load);
    if (shared) {
      initialProductIds = shared.build.items.map((i) => i.productId);
    }
  }
  // Deterministic list URLs (?list=<code>) — decode to numIds, resolve
  // against the already-fetched catalog. Unknown ids just drop out.
  if (!initialProductIds && list) {
    const decoded = decodeListCode(list);
    if (decoded && decoded.items.length > 0) {
      const byNum = new Map(products.map((p) => [p.numId, p.id]));
      const ids = decoded.items
        .map((i) => byNum.get(i.numId))
        .filter((id): id is string => Boolean(id));
      if (ids.length > 0) initialProductIds = ids;
    }
  }

  return (
    <>
    <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Rig Configurator", path: "/builder" },
          ]),
        )}
      />
      <header className="mb-10 max-w-2xl">
        <span className="label-spaced text-gold">Rig configurator</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Spec your sim racing rig, part by part.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Pick components and we&rsquo;ll flag what doesn&rsquo;t fit —
          ecosystems, mounting, console licensing, torque. When it looks
          right, we&rsquo;ll build it for you.
        </p>
      </header>
      <Builder
        categories={categories}
        products={products}
        initialProductIds={initialProductIds}
        addProductId={add}
      />

      {/* How-it-works prose — single source in lib/configurator/category-copy.ts. */}
      <section className="mt-16 max-w-3xl border-t border-border/60 pt-10">
        <span className="label-spaced text-gold">How it works</span>
        <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight md:text-3xl">
          Compatibility-checked before checkout
        </h2>
        <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
          {BUILDER_INTRO.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </section>
    </main>
    <CtaBand
      eyebrow="Skip the box pile"
      heading="Spec it here. We'll build it there."
      body="Save your build and hand it to us — TrophySim sources the parts, installs on-site anywhere in Texas, and calibrates every input before we leave."
      ctaHref="/contact?source=cta-builder"
    />
    </>
  );
}
