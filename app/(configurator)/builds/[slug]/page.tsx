import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Pencil, Star } from "lucide-react";
import { canonical } from "@/lib/seo";
import { formatPrice } from "@/lib/configurator/format";
import { getBuildBySlug, getCategories } from "@/lib/configurator/queries";
import { getBuilderReviews } from "@/lib/configurator/build-reviews";
import { getCombinedPriceHistory } from "@/lib/configurator/price-history";
import { encodeListCode } from "@/lib/configurator/list-code";
import { evaluateBuild } from "@/lib/configurator/rules";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import type { Platform } from "@/lib/configurator/types";
import { PublishBuild } from "@/components/configurator/publish-build";
import { VerdictMessage } from "@/components/configurator/verdict-message";
import { BuildComments } from "@/components/configurator/comments";
import {
  BuildPhotoGallery,
  BuildPhotosManager,
} from "@/components/configurator/build-photos";
import { VoteButton } from "@/components/configurator/vote-button";
import { ReportButton } from "@/components/configurator/report-button";
import { PriceHistoryChart } from "@/components/configurator/price-history-chart";
import { getBuildComments } from "@/lib/configurator/queries";

export const revalidate = 3600;

/** Static gold star row — mirrors the Stars pattern in components/configurator/reviews.tsx. */
function BuilderStars({ value }: { value: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`size-3.5 ${
            i <= Math.round(value)
              ? "fill-gold stroke-gold"
              : "stroke-muted-foreground/40"
          }`}
        />
      ))}
    </span>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const shared = await getBuildBySlug(slug);
  const published = Boolean(shared?.build.publishedAt);
  // Root layout template appends "| TrophySim".
  const title = published
    ? `${shared?.build.name ?? "Completed Build"} — Completed Sim Racing Build`
    : "Shared Rig Build";
  const description =
    shared?.build.description ??
    "A sim racing rig specced in the TrophySim configurator — parts, compatibility, and pricing.";
  const url = canonical(`/builds/${slug}`);
  const cover = shared?.photos[0]?.url;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      ...(cover ? { images: [cover] } : {}),
    },
    // Published community builds are indexable; private share links are not.
    robots: { index: published, follow: true },
  };
}

export default async function BuildPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [shared, categories] = await Promise.all([
    getBuildBySlug(slug),
    getCategories(),
  ]);
  if (!shared) notFound();
  const { build, products, userName, userUsername, photos } = shared;
  const comments = build.publishedAt ? await getBuildComments(build.id) : [];
  const [builderReviews, combinedHistory] = await Promise.all([
    getBuilderReviews(
      build.userId,
      products.map((p) => p.id),
    ),
    getCombinedPriceHistory(products.map((p) => p.id)),
  ]);
  const combinedDaily = combinedHistory.map((d) => ({
    day: d.day,
    priceCents: d.totalCents,
  }));
  const trackedCount = combinedHistory.at(-1)?.itemsCovered ?? 0;
  const listCode =
    products.length > 0
      ? encodeListCode(products.map((p) => ({ numId: p.numId })))
      : null;
  const { verdicts, platforms } = evaluateBuild(products);
  const totalCents = products.reduce((sum, p) => sum + (p.msrpCents ?? 0), 0);
  const categoryOrder = new Map(categories.map((c) => [c.id, c.sortOrder]));
  const sorted = [...products].sort(
    (a, b) => (categoryOrder.get(a.categoryId) ?? 99) - (categoryOrder.get(b.categoryId) ?? 99),
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
      <header className="mb-8">
        <span className="label-spaced text-gold">
          {build.publishedAt ? "Completed build" : "Shared build"}
        </span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          {build.name ?? "Sim racing rig"}
        </h1>
        {build.publishedAt && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              by{" "}
              {userUsername ? (
                <Link
                  href={`/u/${userUsername}`}
                  className="font-medium text-gold underline-offset-4 hover:underline"
                >
                  {userName ?? userUsername}
                </Link>
              ) : (
                (userName ?? "anonymous")
              )}{" "}
              ·{" "}
              {build.publishedAt.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
            <VoteButton buildSlug={build.slug} />
            <ReportButton targetType="build" targetId={build.id} />
          </div>
        )}
        {build.description && (
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
            {build.description}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="font-display text-2xl font-semibold">
            {formatPrice(totalCents)}
          </span>
          <span className="text-sm text-muted-foreground">MSRP estimate</span>
          <span className="flex items-center gap-2">
            {platforms.map((platform: Platform) => (
              <span
                key={platform}
                className="rounded-sm border border-gold/60 bg-gold/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-gold"
              >
                {PLATFORM_LABELS[platform]}
              </span>
            ))}
          </span>
        </div>
      </header>

      <BuildPhotoGallery
        photos={photos}
        buildName={build.name ?? "Sim racing rig"}
      />

      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="label-spaced text-gold">Parts list</h2>
        {listCode && (
          <Link
            href={`/list/${listCode}`}
            className="text-xs font-medium text-gold underline-offset-4 hover:underline"
          >
            Permalink
          </Link>
        )}
      </div>
      <div className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
        {sorted.map((p) => {
          const builderReview = builderReviews.get(p.id);
          return (
            <div key={p.id} className="px-5 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {p.category.singular}
                  </p>
                  <Link
                    href={`/parts/${p.categoryId}/${p.slug}`}
                    className="block truncate text-sm font-medium hover:text-gold"
                  >
                    {p.name}
                  </Link>
                </div>
                <span className="shrink-0 text-sm font-medium">
                  {formatPrice(p.msrpCents)}
                </span>
              </div>
              {builderReview && (
                <div className="mt-3 rounded-sm border border-gold/30 bg-gold/5 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">
                      Builder&rsquo;s review
                    </span>
                    <BuilderStars value={builderReview.rating} />
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {builderReview.body}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {verdicts.length > 0 && (
        <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
          {verdicts.map((v, i) => (
            <li key={i}>
              {v.level === "incompatible" ? "⛔" : v.level === "warning" ? "⚠️" : "ℹ️"}{" "}
              <VerdictMessage verdict={v} />
            </li>
          ))}
        </ul>
      )}

      {combinedDaily.length >= 2 && (
        <section className="mt-10">
          <h2 className="label-spaced text-gold">Price history</h2>
          <div className="mt-3">
            <PriceHistoryChart
              points={combinedDaily}
              caption={
                trackedCount < products.length
                  ? `Build total, best price per day — tracking ${trackedCount} of ${products.length} parts.`
                  : "Build total, best price per day (vendor offers, falling back to MSRP)."
              }
            />
          </div>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={`/contact?source=configurator&build=${build.slug}`}
          className="group inline-flex h-12 items-center gap-2 rounded-sm border border-gold bg-gold px-8 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
        >
          Get this built
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link
          href={`/builder?load=${build.slug}`}
          className="inline-flex h-12 items-center gap-2 rounded-sm border border-border px-8 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
        >
          <Pencil className="size-4" />
          Customize
        </Link>
      </div>

      <BuildPhotosManager
        slug={build.slug}
        buildId={build.id}
        ownerId={build.userId}
        photos={photos}
      />

      <PublishBuild
        slug={build.slug}
        ownerId={build.userId}
        initialTitle={build.name}
        initialDescription={build.description}
        isPublished={Boolean(build.publishedAt)}
      />

      {build.publishedAt && (
        <BuildComments
          buildSlug={build.slug}
          buildOwnerId={build.userId}
          buildPath={`/builds/${build.slug}`}
          comments={comments}
        />
      )}

      <p className="mt-6 text-xs text-muted-foreground/70">
        Prices are manufacturer MSRPs for planning. TrophySim sources, installs,
        and calibrates — installation quoted separately.
      </p>
    </main>
  );
}
