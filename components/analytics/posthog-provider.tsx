"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";
import { IdentifyUser } from "@/components/analytics/identify-user";

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

/**
 * React hydration-failure telemetry (#418/#423/#425). A flaky, self-recovering
 * mismatch was seen on /builder?list= in prod builds (TODO.md) but resists
 * local reproduction — so every real-user occurrence reports the context
 * needed to find the pattern: exact URL, whether this was a first visit
 * (empty build storage), and how the page was reached.
 */
function armHydrationTelemetry() {
  window.addEventListener("error", (event) => {
    const msg = String(event.error?.message ?? event.message ?? "");
    if (!/Minified React error #4(18|23|25)/.test(msg)) return;
    let firstVisit = true;
    try {
      firstVisit = window.localStorage.getItem("trophysim-build-v1") === null;
    } catch {}
    posthog.capture("hydration_mismatch", {
      error_code: /#(\d+)/.exec(msg)?.[1] ?? "unknown",
      path: window.location.pathname,
      query: window.location.search,
      first_visit_storage: firstVisit,
      referrer: document.referrer || "(direct)",
      nav_type:
        performance.getEntriesByType("navigation")[0] &&
        (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming).type,
    });
  });
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!posthogKey || typeof window === "undefined") return;
    armHydrationTelemetry();

    posthog.init(posthogKey, {
      api_host: "/ingest",
      ui_host: posthogHost,
      defaults: "2025-05-24",
      capture_pageview: false,
      capture_pageleave: true,
      persistence: "memory",
      disable_session_recording: false,
      // Error tracking: unhandled exceptions and promise rejections report
      // themselves. Browser-extension noise stays out (it isn't our bug).
      capture_exceptions: true,
      error_tracking: { captureExtensionExceptions: false },
      // Real-user Web Vitals (LCP/CLS/INP…) — the ground truth for any
      // future performance work; curl numbers only see the network half.
      capture_performance: { web_vitals: true },
    });
  }, []);

  if (!posthogKey) return <>{children}</>;

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PageviewTracker />
      </Suspense>
      <IdentifyUser />
      {children}
    </PHProvider>
  );
}

function PageviewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ph = usePostHog();

  useEffect(() => {
    if (!ph || !pathname) return;
    const qs = searchParams?.toString();
    const url = `${window.location.origin}${pathname}${qs ? `?${qs}` : ""}`;
    ph.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams, ph]);

  return null;
}
