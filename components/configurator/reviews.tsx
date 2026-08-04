"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Star, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  deleteReview,
  upsertReview,
} from "@/lib/configurator/actions";
import type { ReviewWithUser } from "@/lib/configurator/queries";
import { track } from "@/lib/analytics";
import { Textarea } from "@/components/ui/textarea";
import { ReportButton } from "@/components/configurator/report-button";

/** Static star row (also used in tables/summaries). */
export function Stars({
  value,
  className = "size-4",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${className} ${
            i <= Math.round(value)
              ? "fill-gold stroke-gold"
              : "stroke-muted-foreground/40"
          }`}
        />
      ))}
    </span>
  );
}

export function ReviewsSection({
  productId,
  productSlug,
  productPath,
  reviews,
}: {
  productId: string;
  productSlug: string;
  /** e.g. /parts/wheelbase/moza-r12 — for the sign-in redirect. */
  productPath: string;
  reviews: ReviewWithUser[];
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const myReview = session
    ? reviews.find((r) => r.userId === session.user.id)
    : undefined;

  const [rating, setRating] = useState(myReview?.rating ?? 0);
  const [hovered, setHovered] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const body = String(new FormData(e.currentTarget).get("body") ?? "");
    const result = await upsertReview({ productId, rating, body });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    track("review_submitted", {
      product_slug: productSlug,
      rating,
      updated: Boolean(myReview),
    });
    setEditing(false);
    router.refresh();
  }

  async function handleDelete(reviewId: string) {
    const result = await deleteReview(reviewId);
    if (result.ok) router.refresh();
  }

  const showForm = session && (!myReview || editing);

  return (
    <div className="space-y-6">
      {/* Write / edit */}
      {!session ? (
        <p className="rounded-sm border border-border/70 bg-card px-5 py-4 text-sm text-muted-foreground">
          <Link
            href={`/login?next=${encodeURIComponent(productPath)}`}
            className="font-medium text-gold underline underline-offset-4"
          >
            Sign in
          </Link>{" "}
          or{" "}
          <Link
            href="/signup"
            className="font-medium text-gold underline underline-offset-4"
          >
            create an account
          </Link>{" "}
          to review this part.
        </p>
      ) : showForm ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-sm border border-border/70 bg-card p-5"
          noValidate
        >
          <p className="text-sm font-medium">
            {myReview ? "Edit your review" : "Review this part"}
          </p>
          <div
            className="flex items-center gap-1"
            onMouseLeave={() => setHovered(0)}
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setRating(i)}
                onMouseEnter={() => setHovered(i)}
                aria-label={`${i} star${i > 1 ? "s" : ""}`}
                className="p-0.5"
              >
                <Star
                  className={`size-6 transition-colors ${
                    i <= (hovered || rating)
                      ? "fill-gold stroke-gold"
                      : "stroke-muted-foreground/40"
                  }`}
                />
              </button>
            ))}
          </div>
          <Textarea
            name="body"
            rows={4}
            required
            maxLength={2000}
            defaultValue={myReview?.body ?? ""}
            placeholder="How does it feel? Build quality, software, what you'd tell a friend…"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={pending || rating === 0}
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-gold bg-gold px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
            >
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {myReview ? "Update review" : "Post review"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          You reviewed this part.{" "}
          <button
            type="button"
            onClick={() => {
              setRating(myReview?.rating ?? 0);
              setEditing(true);
            }}
            className="font-medium text-gold underline underline-offset-4"
          >
            Edit your review
          </button>
        </p>
      )}

      {/* List */}
      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No reviews yet — be the first.
        </p>
      ) : (
        <ul className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
          {reviews.map((review) => {
            // Author only — admin moderation lives in /admin/reports (the
            // server action still permits admins).
            const canDelete = session && review.userId === session.user.id;
            return (
              <li key={review.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Stars value={review.rating} className="size-3.5" />
                    <span className="text-sm font-medium">
                      {review.userUsername ? (
                        <Link
                          href={`/u/${review.userUsername}`}
                          className="underline-offset-4 hover:text-gold hover:underline"
                        >
                          {review.userName ?? review.userUsername}
                        </Link>
                      ) : (
                        (review.userName ?? "anonymous")
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <span className="flex items-center gap-1">
                    <ReportButton targetType="review" targetId={review.id} />
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(review.id)}
                        aria-label="Delete review"
                        className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                  {review.body}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
