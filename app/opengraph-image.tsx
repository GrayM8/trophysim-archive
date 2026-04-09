import { ImageResponse } from "next/og";

export const alt = "TrophySim — Championship standard, delivered.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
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
          Trophy Sim Solutions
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
            }}
          >
            <span>Championship standard,</span>
            <span style={{ color: "#BA7517" }}>delivered.</span>
          </div>
          <div
            style={{
              fontSize: 32,
              color: "rgba(245,244,239,0.7)",
              maxWidth: 900,
            }}
          >
            Turnkey sim racing builds — sourced, installed, and calibrated by
            people who care.
          </div>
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
    ),
    { ...size },
  );
}
