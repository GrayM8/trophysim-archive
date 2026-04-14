export const site = {
  name: "TrophySim",
  legalName: "Trophy Sim Solutions LLC",
  tagline: "Championship standard, delivered.",
  description:
    "TrophySim designs, sources, installs, and calibrates professional sim racing systems for motorsport teams, training facilities, and enterprise clients.",
  url: "https://www.trophysim.com",
  domains: {
    primary: "trophysim.com",
    feeder: "trophysimsolutions.com",
    sending: "notify.trophysim.com",
  },
  email: {
    // Public-facing contact address (footer, contact sidebar, privacy policy, mailto links).
    contact: "mark@trophysim.com",
    // Contact form notifications: TO Mark, CC Gray and Dylan.
    notifyTo: "mark@trophysim.com",
    notifyCc: ["gray@trophysim.com", "dylan@trophysim.com"],
  },
  nav: [
    { href: "/", label: "Home" },
    { href: "/services", label: "Services" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Get a quote" },
  ] as const,
  social: [
    { label: "Instagram", href: "https://www.instagram.com/trophysim", icon: "instagram" },
    // TODO: replace with TrophySim company LinkedIn page once created.
    // Currently points to Mark's personal profile as a placeholder.
    { label: "LinkedIn", href: "https://www.linkedin.com/in/mark-yuan-6a2310385/", icon: "linkedin" },
  ] as { label: string; href: string; icon: "instagram" | "linkedin" }[],
} as const;

export type SiteConfig = typeof site;
