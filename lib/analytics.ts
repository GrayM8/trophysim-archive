"use client";

import posthog from "posthog-js";

/**
 * Thin capture wrapper: no-ops when PostHog is disabled (no key) or during
 * SSR, so components can call it unconditionally.
 */
export function track(event: string, props?: Record<string, unknown>) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY || typeof window === "undefined") {
    return;
  }
  posthog.capture(event, props);
}
