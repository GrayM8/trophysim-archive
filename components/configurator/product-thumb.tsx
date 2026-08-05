"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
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
  X,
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

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fullscreen image viewer — backdrop blur, X or click-away to close. */
function Lightbox({
  open,
  onClose,
  src,
  alt,
}: {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/60 p-4 backdrop-blur-sm sm:p-10"
          onClick={onClose}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-sm border border-white/20 p-1.5 text-white/80 transition-colors hover:border-gold hover:text-gold"
          >
            <X className="size-5" />
          </button>
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative h-full w-full max-w-4xl overflow-hidden rounded-sm bg-white"
          >
            <Image
              src={src}
              alt={alt}
              fill
              sizes="90vw"
              className="object-contain p-4"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/**
 * Product image with a category-icon placeholder until real photography /
 * press shots are uploaded via the admin. Falls back to the icon at RUNTIME
 * when the remote image fails to load (flaky CDN hosts) — and only real,
 * loaded images are clickable (opens the fullscreen lightbox).
 *
 * Pass `zoomable={false}` when the thumb renders INSIDE an anchor/Link
 * (whole-card links): the zoom affordance would hijack the card's
 * navigation and illegally nest a focusable control in a link.
 */
export function ProductThumb({
  imageUrl,
  categoryId,
  name,
  size = 48,
  zoomable = true,
}: {
  imageUrl: string | null;
  categoryId: string;
  name: string;
  size?: number;
  zoomable?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  if (imageUrl && !failed) {
    const img = (
      <Image
        src={imageUrl}
        alt={name}
        width={size}
        height={size}
        onError={() => setFailed(true)}
        className="rounded-sm border border-border/60 bg-white object-contain"
        style={{ width: size, height: size }}
      />
    );
    if (!zoomable) {
      return <span className="shrink-0 rounded-sm">{img}</span>;
    }
    return (
      <>
        {/* span[role=button] — the zoomable thumb sits next to (never
            inside) row links, and a real <button> can't legally nest
            in an <a> anyway. */}
        <span
          role="button"
          tabIndex={0}
          aria-label={`View ${name} image full screen`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setZoomed(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              setZoomed(true);
            }
          }}
          className="shrink-0 cursor-zoom-in rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {img}
        </span>
        <Lightbox
          open={zoomed}
          onClose={() => setZoomed(false)}
          src={imageUrl}
          alt={name}
        />
      </>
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
