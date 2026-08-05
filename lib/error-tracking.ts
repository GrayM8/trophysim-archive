import "server-only";
import { PostHog } from "posthog-node";

/**
 * Server-side error reporting into PostHog (same project as the analytics
 * funnel, so an exception sits next to the events and person profile that
 * led to it — see components/analytics/posthog-provider.tsx for the client
 * half, which autocaptures unhandled browser errors).
 *
 * Always logs to the console as well: Vercel's runtime logs stay the
 * first place to look during an incident, and they're the only signal when
 * NEXT_PUBLIC_POSTHOG_KEY is unset (local dev, previews without the key).
 */

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

/**
 * Serverless-safe client: reports go out via captureExceptionImmediate, so
 * nothing is left sitting in a batch when the function freezes.
 */
const globalForPosthog = globalThis as unknown as { __phServer?: PostHog };

function client(): PostHog | null {
  if (!posthogKey) return null;
  globalForPosthog.__phServer ??= new PostHog(posthogKey, {
    host: posthogHost,
    flushAt: 1,
    flushInterval: 0,
  });
  return globalForPosthog.__phServer;
}

export type ErrorContext = {
  /** Where it happened, matching our log convention: "configurator-admin". */
  scope: string;
  /** What was being attempted: "createProduct", "price-sync". */
  action?: string;
  /** Anything that makes the failure reproducible — ids, slugs, counts. */
  extra?: Record<string, unknown>;
  /** Attribute to a user when the caller already has a session. */
  userId?: string;
};

function toErrorShape(error: unknown): {
  name: string;
  message: string;
  stack?: string;
} {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { name: "NonError", message: String(error) };
}

/**
 * Report a server-side error. Never throws and never blocks the caller's
 * error path — reporting failures are swallowed after a console warning.
 */
export async function reportError(
  error: unknown,
  context: ErrorContext,
): Promise<void> {
  const shape = toErrorShape(error);
  const label = context.action
    ? `[${context.scope}] ${context.action} failed:`
    : `[${context.scope}]`;
  console.error(label, error);

  const ph = client();
  if (!ph) return;
  try {
    await ph.captureExceptionImmediate(
      error instanceof Error ? error : new Error(shape.message),
      context.userId ?? `server:${context.scope}`,
      {
        scope: context.scope,
        ...(context.action ? { action: context.action } : {}),
        error_name: shape.name,
        error_message: shape.message,
        ...context.extra,
      },
    );
  } catch (reportingError) {
    console.warn("[error-tracking] failed to report:", reportingError);
  }
}
