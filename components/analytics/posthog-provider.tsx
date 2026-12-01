/**
 * ARCHIVE EDITION: analytics are hard-disabled. The archived demo collects
 * nothing — this renders its children only, and deliberately ignores
 * NEXT_PUBLIC_POSTHOG_KEY so a leftover env var can never switch tracking
 * back on. (The /ingest proxy rewrites were removed from next.config.ts.)
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
