import { ImageResponse } from "next/og";
import { ogContentType, ogSize, ogTemplate } from "@/lib/og";

export const alt = "TrophySim — Get a quote.";
export const size = ogSize;
export const contentType = ogContentType;

export default function OpengraphImage() {
  return new ImageResponse(
    ogTemplate({
      eyebrow: "Get a quote",
      title: "Tell us what you want to drive.",
      subtitle: "Quotes typically land within 24 hours.",
    }),
    { ...size },
  );
}
