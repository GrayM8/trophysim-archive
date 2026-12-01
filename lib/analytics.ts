/**
 * ARCHIVE EDITION: analytics are hard-disabled — this is a no-op kept so
 * components can still call track() unconditionally. It never reads
 * NEXT_PUBLIC_POSTHOG_KEY, so a leftover env var cannot re-enable capture.
 */
export function track(event: string, props?: Record<string, unknown>) {
  void event;
  void props;
}
