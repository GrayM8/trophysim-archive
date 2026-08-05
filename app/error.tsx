"use client";

import { useEffect } from "react";
import Link from "next/link";
import posthog from "posthog-js";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Route-level error boundary. Renders in place of the page's content (the
 * nav and footer survive), reports to PostHog, and offers a retry —
 * `reset()` re-renders the segment, which recovers transient failures like
 * a dropped database connection.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    posthog.captureException(error, {
      scope: "route-boundary",
      ...(error.digest ? { digest: error.digest } : {}),
    });
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-start px-6 py-24 md:py-32">
      <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
        <AlertTriangle className="size-4 text-gold" />
        Something went wrong
      </span>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
        That page didn&rsquo;t load.
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">
        The error has been logged and we&rsquo;ll look at it. Try again — most
        of these are momentary.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="group inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
        >
          <RotateCcw className="size-4" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
        >
          Back to home
        </Link>
      </div>
      {error.digest && (
        <p className="mt-8 font-mono text-xs text-muted-foreground/60">
          Reference: {error.digest}
        </p>
      )}
    </main>
  );
}
