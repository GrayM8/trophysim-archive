import { ImageResponse } from "next/og";
import { ogContentType, ogSize, ogTemplate } from "@/lib/og";

export const alt = "About TrophySim — Engineers who race.";
export const size = ogSize;
export const contentType = ogContentType;

export default function OpengraphImage() {
  return new ImageResponse(
    ogTemplate({
      eyebrow: "About TrophySim",
      title: "Engineers who race.",
      subtitle:
        "Built by two University of Texas engineers who think sim racing deserves real motorsport rigor.",
    }),
    { ...size },
  );
}
