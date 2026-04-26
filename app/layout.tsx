import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { cn } from "@/lib/utils";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { BrandsMarquee } from "@/components/sections/brands-marquee";
import { Grain } from "@/components/effects/grain";
import { LayoutChrome } from "@/components/layout-chrome";
import { ThemeProvider } from "@/components/theme-provider";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { Analytics } from "@vercel/analytics/next";
import {
  jsonLdScript,
  organizationJsonLd,
  siteUrl,
  websiteJsonLd,
} from "@/lib/seo";
import { site } from "@/lib/site";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${site.name} | ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "sim racing",
    "sim racing installation",
    "sim racing setup",
    "racing simulator",
    "direct drive wheelbase",
    "racing rig builder",
    "Texas sim racing",
    "enterprise sim racing",
  ],
  authors: [{ name: site.legalName }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: site.name,
    title: `${site.name} | ${site.tagline}`,
    description: site.description,
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 600,
        alt: "TrophySim homepage — Championship standard, delivered. Custom sim racing rig with triple monitor setup.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} | ${site.tagline}`,
    description: site.description,
    images: [
      {
        url: "/opengraph-image.png",
        alt: "TrophySim homepage — Championship standard, delivered. Custom sim racing rig with triple monitor setup.",
      },
    ],
  },
  alternates: {
    canonical: siteUrl,
  },
  other: {
    "og:logo": `${siteUrl}/logo_ch.png`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        barlow.variable,
        barlowCondensed.variable,
      )}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");var d=window.matchMedia("(prefers-color-scheme:dark)").matches;var c=t==="dark"||(t!=="light"&&d)?"dark":"light";document.documentElement.classList.add(c)}catch(e){}})()`,
          }}
        />
        <ThemeProvider>
          <PostHogProvider>
            <LayoutChrome
              grain={<Grain />}
              header={<Nav />}
              footer={
                <>
                  <BrandsMarquee />
                  <Footer />
                </>
              }
            >
              {children}
            </LayoutChrome>
          </PostHogProvider>
        </ThemeProvider>
        <Analytics />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(organizationJsonLd())}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(websiteJsonLd())}
        />
      </body>
    </html>
  );
}
