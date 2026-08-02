import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowBigUp, ArrowRight, MessageSquare } from "lucide-react";
import { formatPrice } from "@/lib/configurator/format";
import {
  getProductsByIds,
  getPublishedBuilds,
  getReviewsByUser,
  getUserByUsername,
} from "@/lib/configurator/queries";
import { Stars } from "@/components/configurator/reviews";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getUserByUsername(username.toLowerCase());
  if (!profile) return {};
  return {
    title: `${profile.name} (@${profile.username}) | TrophySim`,
    robots: { index: false, follow: true },
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await getUserByUsername(username.toLowerCase());
  if (!profile) notFound();

  const [allPublished, reviews] = await Promise.all([
    getPublishedBuilds(),
    getReviewsByUser(profile.id, 5),
  ]);
  const builds = allPublished.filter((b) => b.userId === profile.id);
  const buildProductIds = [
    ...new Set(builds.flatMap((b) => b.items.map((i) => i.productId))),
  ];
  const products = await getProductsByIds(buildProductIds);
  const productById = new Map(products.map((p) => [p.id, p]));

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
      <header>
        <span className="label-spaced text-gold">@{profile.username}</span>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          {profile.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Member since{" "}
          {profile.createdAt.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}{" "}
          · {builds.length} published build{builds.length === 1 ? "" : "s"} ·{" "}
          {reviews.length === 5 ? "5+" : reviews.length} review
          {reviews.length === 1 ? "" : "s"}
        </p>
      </header>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Published builds
        </h2>
        {builds.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nothing published yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {builds.map((build) => {
              const totalCents = build.items.reduce(
                (sum, i) =>
                  sum + (productById.get(i.productId)?.msrpCents ?? 0),
                0,
              );
              return (
                <Link
                  key={build.id}
                  href={`/builds/${build.slug}`}
                  className="group rounded-sm border border-border/70 bg-card p-5 transition-colors hover:border-gold/60"
                >
                  <h3 className="font-display text-xl font-semibold tracking-tight group-hover:text-gold">
                    {build.name ?? `Build ${build.slug}`}
                  </h3>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-medium">{formatPrice(totalCents)}</span>
                    <span className="flex items-center gap-3 text-xs text-muted-foreground">
                      {build.voteCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-gold">
                          <ArrowBigUp className="size-3.5 fill-gold" />
                          {build.voteCount}
                        </span>
                      )}
                      {build.commentCount > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="size-3.5" />
                          {build.commentCount}
                        </span>
                      )}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Recent reviews
          </h2>
          <ul className="mt-4 divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
            {reviews.map((review) => (
              <li key={review.id} className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <Stars value={review.rating} className="size-3.5" />
                  <Link
                    href={`/parts/${review.categoryId}/${review.productSlug}`}
                    className="text-sm font-medium hover:text-gold"
                  >
                    {review.productName}
                  </Link>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {review.body}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-12">
        <Link
          href="/builds"
          className="group inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-gold"
        >
          Browse all completed builds
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </p>
    </main>
  );
}
