import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { breadcrumbJsonLd, canonical, jsonLdScript } from "@/lib/seo";
import { formatPrice } from "@/lib/configurator/format";
import {
  getProductsByIds,
  getPublishedGuides,
} from "@/lib/configurator/queries";
import { CtaBand } from "@/components/sections/cta-band";

export const revalidate = 300;

// Root layout template appends "| TrophySim".
const title = "Sim Racing Build Guides";
const description =
  "Curated sim racing rig builds by tier — hand-picked parts lists from the team that installs them professionally. Open any guide in the configurator and make it yours.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: canonical("/guides") },
  openGraph: { title, description, url: canonical("/guides") },
};

export default async function GuidesPage() {
  const guides = await getPublishedGuides();
  const allIds = [
    ...new Set(guides.flatMap((g) => g.build.items.map((i) => i.productId))),
  ];
  const products = await getProductsByIds(allIds);
  const productById = new Map(products.map((p) => [p.id, p]));

  return (
    <>
    <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Build Guides", path: "/guides" },
          ]),
        )}
      />
      <header className="mb-10 max-w-2xl">
        <span className="label-spaced text-gold">Build guides</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Proven builds, by tier.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Parts lists we stand behind — curated by the same team that installs
          them. They mirror our{" "}
          <Link href="/services" className="text-gold underline underline-offset-4">
            installed packages
          </Link>
          , and every one opens in the configurator.
        </p>
      </header>

      {guides.length === 0 ? (
        <p className="rounded-sm border border-border/70 bg-card p-10 text-muted-foreground">
          Guides are being written — check back soon.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {guides.map((guide) => {
            const parts = guide.build.items
              .map((i) => productById.get(i.productId))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));
            const totalCents = parts.reduce(
              (sum, p) => sum + (p.msrpCents ?? 0),
              0,
            );
            return (
              <Link
                key={guide.id}
                href={`/guides/${guide.slug}`}
                className="group flex flex-col justify-between rounded-sm border border-border/70 bg-card p-6 transition-colors hover:border-gold/60"
              >
                <div>
                  {guide.tier && (
                    <span className="rounded-sm border border-gold/60 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-gold">
                      {guide.tier}
                    </span>
                  )}
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight group-hover:text-gold">
                    {guide.title}
                  </h2>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {guide.blurb}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <span className="font-display text-lg font-semibold">
                    {formatPrice(totalCents)}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {parts.length} parts
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-gold transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
    <CtaBand
      eyebrow="Beyond the parts list"
      heading="Every guide here is a rig we'll build."
      body="These lists mirror our installed packages — pick one and we handle sourcing, assembly, and calibration end to end."
      ctaHref="/contact?source=cta-guides"
    />
    </>
  );
}
