"use client";

import { ExternalLink } from "lucide-react";
import { track } from "@/lib/analytics";

export function OfferLink({
  href,
  vendor,
  productSlug,
  children,
}: {
  href: string;
  vendor: string;
  productSlug: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      onClick={() =>
        track("affiliate_clicked", { vendor, product_slug: productSlug })
      }
      className="inline-flex items-center gap-1.5 text-sm font-medium text-gold underline-offset-4 hover:underline"
    >
      {children}
      <ExternalLink className="size-3.5" />
    </a>
  );
}
