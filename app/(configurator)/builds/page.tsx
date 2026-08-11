import type { Metadata } from "next";
import Link from "next/link";
import NextImage from "next/image";
import { ArrowBigUp, ArrowRight, MessageSquare } from "lucide-react";
import { breadcrumbJsonLd, canonical, jsonLdScript, ogImage } from "@/lib/seo";
import { formatPrice } from "@/lib/configurator/format";
import {
  getProductsByIds,
  getPublishedBuilds,
} from "@/lib/configurator/queries";
import { resolvePlatforms } from "@/lib/configurator/rules";
import { buildCardMeta } from "@/lib/configurator/build-highlights";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import type { Platform } from "@/lib/configurator/types";
import { CtaBand } from "@/components/sections/cta-band";

// Root layout template appends "| TrophySim".
const title = "Completed Sim Racing Builds";
const description =
  "Real rigs specced by the community in the TrophySim configurator — parts lists, prices, and platform support.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: canonical("/builds") },
  openGraph: { ...ogImage, title, description, url: canonical("/builds") },
};

export default async function CompletedBuildsPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  const { sort } = await searchParams;
  const topFirst = sort === "top";
  const published = await getPublishedBuilds();
  if (topFirst) {
    published.sort(
      (a, b) =>
        b.voteCount - a.voteCount ||
        (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0),
    );
  }
  const allIds = [
    ...new Set(published.flatMap((b) => b.items.map((i) => i.productId))),
  ];
  const products = await getProductsByIds(allIds);
  const productById = new Map(products.map((p) => [p.id, p]));

  const cards = published.map((build) => {
    const parts = build.items
      .map((i) => productById.get(i.productId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const totalCents = parts.reduce((sum, p) => sum + (p.msrpCents ?? 0), 0);
    const platforms = resolvePlatforms(parts);
    const { coverImage, highlights } = buildCardMeta(parts, {
      photoUrl: build.coverUrl,
    });
    return {
      build,
      totalCents,
      platforms,
      coverImage,
      isPhoto: Boolean(build.coverUrl),
      highlights,
      partCount: parts.length,
    };
  });

  return (
    <>
    <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript(
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Completed Builds", path: "/builds" },
          ]),
        )}
      />
      <header className="mb-10 max-w-2xl">
        <span className="label-spaced text-gold">Completed builds</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Rigs the community specced.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Builds from real users, published from the{" "}
          <Link href="/builder" className="text-gold underline underline-offset-4">
            configurator
          </Link>
          . Open one to see every part — or clone it and make it yours.
        </p>
      </header>

      {cards.length > 0 && (
        <div className="mb-4 flex items-center gap-4 text-xs font-medium uppercase tracking-[0.14em]">
          <Link
            href="/builds"
            className={!topFirst ? "text-gold" : "text-muted-foreground hover:text-foreground"}
          >
            Newest
          </Link>
          <Link
            href="/builds?sort=top"
            className={topFirst ? "text-gold" : "text-muted-foreground hover:text-foreground"}
          >
            Top voted
          </Link>
        </div>
      )}

      {cards.length === 0 ? (
        <div className="rounded-sm border border-border/70 bg-card p-10">
          <p className="text-muted-foreground">
            No published builds yet — yours could be the first.
          </p>
          <Link
            href="/builder"
            className="group mt-5 inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Start a build
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map(({ build, totalCents, platforms, coverImage, isPhoto, highlights, partCount }) => (
            <Link
              key={build.id}
              href={`/builds/${build.slug}`}
              className="group flex flex-col justify-between overflow-hidden rounded-sm border border-border/70 bg-card transition-colors hover:border-gold/60"
            >
              {coverImage && (
                <span
                  className={`relative block aspect-video w-full overflow-hidden border-b border-border/60 ${
                    isPhoto ? "bg-muted/40" : "bg-white"
                  }`}
                >
                  <NextImage
                    src={coverImage}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className={`transition-transform duration-300 group-hover:scale-[1.02] ${
                      isPhoto ? "object-cover" : "object-contain p-8"
                    }`}
                  />
                </span>
              )}
              <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight group-hover:text-gold">
                  {build.name ?? `Build ${build.slug}`}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  by {build.userName ?? "anonymous"} ·{" "}
                  {build.publishedAt?.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
                {highlights.length > 0 && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {highlights.join(" · ")}
                  </p>
                )}
                {build.description && (
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {build.description}
                  </p>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-lg font-semibold">
                  {formatPrice(totalCents)}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {partCount} part{partCount === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {build.voteCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-gold">
                      <ArrowBigUp className="size-3.5 fill-gold" />
                      {build.voteCount}
                    </span>
                  )}
                  {build.commentCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <MessageSquare className="size-3.5" />
                      {build.commentCount}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    {platforms.map((platform: Platform) => (
                      <span
                        key={platform}
                        className="rounded-sm border border-gold/60 bg-gold/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-gold"
                      >
                        {PLATFORM_LABELS[platform]}
                      </span>
                    ))}
                  </span>
                </span>
              </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
    <CtaBand
      eyebrow="Yours could be next"
      heading="Dream it here. Drive it at home."
      body="Publish your build to the gallery — or skip the DIY and have TrophySim deliver it assembled, wired, and race-ready."
      ctaHref="/contact?source=cta-gallery"
    />
    </>
  );
}
