import { ImageResponse } from "next/og";
import { ogContentType, ogSize, ogTemplate } from "@/lib/og";

export const alt = "TrophySim Services — Everything between the idea and the apex.";
export const size = ogSize;
export const contentType = ogContentType;

export default function OpengraphImage() {
  return new ImageResponse(
    ogTemplate({
      eyebrow: "Services",
      title: "Everything between the idea and the apex.",
      subtitle:
        "Consultation, sourcing, installation, calibration. End to end.",
    }),
    { ...size },
  );
}
