import type { ReactElement } from "react";

/**
 * Shared OG image template + dimensions. Each route's `opengraph-image.tsx`
 * imports `ogTemplate(props)` and wraps it in an ImageResponse.
 *
 * Keep the markup simple — Satori (the renderer behind next/og) supports
 * a limited subset of CSS. Flexbox is fine; grid, transforms, and most
 * pseudo-elements are not.
 */
export const ogSize = { width: 1200, height: 630 } as const;
export const ogContentType = "image/png" as const;

export type OgProps = {
  /** Small uppercase tag at the top — usually the page name. */
  eyebrow: string;
  /** Large headline below the eyebrow. */
  title: string;
  /** Optional descriptive line under the headline. */
  subtitle?: string;
};

export function ogTemplate({ eyebrow, title, subtitle }: OgProps): ReactElement {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background:
          "radial-gradient(ellipse at top left, rgba(186,117,23,0.35) 0%, rgba(17,17,17,1) 60%)",
        color: "#f5f4ef",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          fontSize: 24,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: "#BA7517",
          fontWeight: 600,
        }}
      >
        {eyebrow}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div
          style={{
            fontSize: 96,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: -3,
            display: "flex",
            flexDirection: "column",
            color: "#f5f4ef",
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: 32,
              color: "rgba(245,244,239,0.7)",
              maxWidth: 1000,
              display: "flex",
            }}
          >
            {subtitle}
          </div>
        )}
      </div>

      <div
        style={{
          fontSize: 22,
          color: "rgba(245,244,239,0.55)",
          display: "flex",
        }}
      >
        trophysim.com
      </div>
    </div>
  );
}
