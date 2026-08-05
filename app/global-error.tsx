"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

/**
 * Last-resort boundary: catches failures in the root layout itself, so it
 * replaces the entire document (its own <html>/<body> — none of the app's
 * providers, fonts, or theme classes are available here). Deliberately
 * dependency-free and inline-styled for that reason.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    posthog.captureException(error, {
      scope: "global-boundary",
      ...(error.digest ? { digest: error.digest } : {}),
    });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#111111",
          color: "#faf7ef",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: "32rem" }}>
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#ba7517",
            }}
          >
            TrophySim
          </p>
          <h1
            style={{
              margin: "16px 0 0",
              fontSize: "36px",
              lineHeight: 1.1,
              fontWeight: 600,
            }}
          >
            Something went wrong.
          </h1>
          <p style={{ margin: "16px 0 0", color: "rgba(250,247,239,0.72)" }}>
            The error has been logged. Reload the page, or head back to the
            home page.
          </p>
          <div style={{ marginTop: "32px", display: "flex", gap: "12px" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                height: "44px",
                padding: "0 24px",
                border: "1px solid #ba7517",
                backgroundColor: "#ba7517",
                color: "#ffffff",
                borderRadius: "2px",
                fontSize: "14px",
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            {/* Plain anchor on purpose: global-error replaces the root
                layout, so a client-side <Link> navigation would render back
                into the very tree that just failed. A full page load is the
                recovery path. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                height: "44px",
                padding: "0 24px",
                display: "inline-flex",
                alignItems: "center",
                border: "1px solid rgba(250,247,239,0.24)",
                color: "rgba(250,247,239,0.86)",
                borderRadius: "2px",
                fontSize: "14px",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                textDecoration: "none",
              }}
            >
              Home
            </a>
          </div>
          {error.digest && (
            <p
              style={{
                marginTop: "32px",
                fontFamily: "ui-monospace, monospace",
                fontSize: "12px",
                color: "rgba(250,247,239,0.4)",
              }}
            >
              Reference: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
