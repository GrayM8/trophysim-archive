import type { NextConfig } from "next";

const posthogAssetHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
// PostHog ingestion endpoints differ from the asset host for cloud — use the assets endpoint pattern.
const posthogAssetsEndpoint = posthogAssetHost.replace(
  "us.i.posthog.com",
  "us-assets.i.posthog.com",
);

const nextConfig: NextConfig = {
  images: {
    // Product images are admin-entered URLs (manufacturer press shots, CDN
    // uploads later) — allow any https host.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `${posthogAssetsEndpoint}/static/:path*` },
      { source: "/ingest/:path*", destination: `${posthogAssetHost}/:path*` },
      { source: "/ingest/decide", destination: `${posthogAssetHost}/decide` },
    ];
  },
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
