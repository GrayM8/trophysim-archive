import { ImageResponse } from "next/og";
import { ogContentType, ogSize, ogTemplate } from "@/lib/og";

export const alt = "TrophySim — Championship standard, delivered.";
export const size = ogSize;
export const contentType = ogContentType;

export default function OpengraphImage() {
  return new ImageResponse(
    ogTemplate({
      eyebrow: "Trophy Sim Solutions",
      title: "Championship standard, delivered.",
      subtitle:
        "Turnkey sim racing builds — sourced, installed, and calibrated by people who care.",
    }),
    { ...size },
  );
}
