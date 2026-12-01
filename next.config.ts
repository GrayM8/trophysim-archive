import type { NextConfig } from "next";

/**
 * Image-host allowlist for /_next/image. A wildcard here would make the
 * optimizer an open proxy anyone can bill against, so hosts are explicit.
 *
 * Grouped by apex domain (`**.x.com` covers subdomains; a bare entry covers
 * the apex) and derived from the hostnames of ACTIVE products' image_url plus
 * categories.image_url. Next caps this array at 50 entries — long-tail vendor
 * images are mirrored onto our Blob store instead (npm run images:mirror-tail,
 * scripts/mirror-tail-images.ts), which also immunizes them against vendor CDN
 * outages. When a new vendor's images 400, add its apex here or mirror them.
 *
 * ARCHIVE: product + category images were mirrored into public/archive/
 * (scripts/archive/mirror-images.mjs). The list stays for the dozen whose
 * vendor URL already 404'd at archive time and so kept their remote URL.
 */
const imageHosts = [
  "**.advancedsimracing.com",
  "**.apexsimracing.com",
  "**.asetek.com",
  "**.asus.com",
  "**.bavariansimtec.com",
  "**.conspit.com",
  "**.ctfassets.net",
  "**.dell.com",
  "**.digitaloceanspaces.com",
  "**.e-pxn.com",
  "**.fanatec.com",
  "**.googleapis.com",
  "**.gtomega.com",
  "**.heusinkveld.com",
  "**.lg.com",
  "**.logitechg.com",
  "**.moddedsim.com",
  "**.mozaracing.com",
  "**.nlr.sh",
  "**.ompracing.com",
  "**.playseat.com",
  "**.playstation.com",
  "**.pt-actuator.com",
  "**.samsung.com",
  "**.shopify.com",
  "**.sigmaintegrale.com",
  "**.simline.eu",
  "**.sparcousa.com",
  "**.staticdj.com",
  "**.thrustmaster.com",
  "**.vercel-storage.com",
  "6sigmasimracing.com",
  "gomezsimindustries.com",
  "gtrsimulator.com",
  "hyperx.com",
  "sensithaptics.com",
  "sim-lab.us",
  "simagic.com",
  "simucube.com",
  "simxpro.com",
  "thebuttkicker.com",
  "trakracer.com",
  "vnmsimulation.com",
  "vpgsim.co.uk",
];

const nextConfig: NextConfig = {
  // Auto-memoizes client components at build time (measured A/B before
  // enabling — see PR #4). Bails out safely on components it can't prove
  // follow the rules of React.
  reactCompiler: true,
  images: {
    remotePatterns: imageHosts.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
  // ARCHIVE: the PostHog /ingest proxy rewrites were removed — analytics are
  // hard-disabled, and nothing should be forwarded even if a stale
  // NEXT_PUBLIC_POSTHOG_* env var lingers in the deployment environment.
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
