"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Armchair,
  Cable,
  Cog,
  Cpu,
  Gauge,
  Glasses,
  Grid3x3,
  Hand,
  LifeBuoy,
  Monitor,
  MonitorUp,
  Move3d,
  Package,
  Footprints,
  GitCommitVertical,
  Vibrate,
  Wrench,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  wheelbase: Cog,
  wheel: LifeBuoy,
  pedals: Footprints,
  "pedal-addon": Wrench,
  cockpit: Gauge,
  seat: Armchair,
  display: Monitor,
  "monitor-mount": MonitorUp,
  vr: Glasses,
  shifter: GitCommitVertical,
  handbrake: Hand,
  "button-box": Grid3x3,
  haptics: Vibrate,
  motion: Move3d,
  compute: Cpu,
  adapter: Cable,
  accessory: Package,
};

/**
 * Product image with a category-icon placeholder until real photography /
 * press shots are uploaded via the admin. Also falls back to the icon at
 * RUNTIME when the remote image fails to load (flaky CDN hosts like
 * oss.conspit.com intermittently fail DNS and 500 the image optimizer).
 */
export function ProductThumb({
  imageUrl,
  categoryId,
  name,
  size = 48,
}: {
  imageUrl: string | null;
  categoryId: string;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return (
      <Image
        src={imageUrl}
        alt={name}
        width={size}
        height={size}
        onError={() => setFailed(true)}
        className="shrink-0 rounded-sm border border-border/60 bg-white object-contain"
        style={{ width: size, height: size }}
      />
    );
  }
  const Icon = CATEGORY_ICONS[categoryId] ?? Package;
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-sm border border-border/60 bg-muted/60 text-muted-foreground/50"
      style={{ width: size, height: size }}
    >
      <Icon className="size-1/2" />
    </span>
  );
}
