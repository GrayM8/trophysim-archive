import { Star } from "lucide-react";
import type { ReviewWithUser } from "@/lib/configurator/queries";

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

/**
 * ARCHIVE EDITION: reviews display read-only. The write/edit form, sign-in
 * prompt, delete and report controls were removed with accounts, and author
 * names render as plain text (profile pages are gone). The id/slug/path
 * props are kept so callers are unchanged.
 */
export function ReviewsSection({
  reviews,
}: {
  productId: string;
  productSlug: string;
  productPath: string;
  reviews: ReviewWithUser[];
}) {
  if (reviews.length === 0) {
    return <p className="text-sm text-muted-foreground">No reviews.</p>;
  }
  return (
    <ul className="divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
      {reviews.map((review) => (
        <li key={review.id} className="px-5 py-4">
          <div className="flex items-center gap-3">
            <Stars value={review.rating} className="size-3.5" />
            <span className="text-sm font-medium">
              {review.userName ?? review.userUsername ?? "anonymous"}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(review.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
            {review.body}
          </p>
        </li>
      ))}
    </ul>
  );
}
