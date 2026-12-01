import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { cn } from "@/lib/utils";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { Grain } from "@/components/effects/grain";
import { LayoutChrome } from "@/components/layout-chrome";
import { ThemeProvider } from "@/components/theme-provider";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { ArchiveBanner } from "@/components/archive-banner";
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
  // ARCHIVE: a frozen demo — keep every page out of search indexes. Pages
  // that declare their own `robots` must also say index: false (Next
  // replaces this object per page; it does not merge).
  robots: { index: false, follow: false },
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
    // No `images` here on purpose. The file convention
    // (`app/**/opengraph-image.jpg` + its `.alt.txt` sibling) emits og:image
    // with dimensions read from the actual file, so they can't drift — the
    // hand-written pair here claimed 1200x600 for a 1200x630 image.
  },
  // Card type only — title/description/image fall back to each page's og:*
  // so subpages don't inherit the homepage copy on twitter:title.
  twitter: {
    card: "summary_large_image",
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
        <ArchiveBanner />
        <ThemeProvider>
          <PostHogProvider>
            <LayoutChrome
              grain={<Grain />}
              header={<Nav />}
              footer={
                // BrandsMarquee temporarily removed (Aug 2026, per Gray —
                // may return); component kept at components/sections/.
                <Footer />
              }
            >
              {children}
            </LayoutChrome>
          </PostHogProvider>
        </ThemeProvider>
        {/* ARCHIVE: Vercel Web Analytics removed with PostHog — no tracking. */}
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
