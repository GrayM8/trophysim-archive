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
    // Founder addresses listed in the footer contact column.
    footerContacts: [
      "mark@trophysim.com",
      "gray@trophysim.com",
      "dylan@trophysim.com",
    ],
  },
  nav: [
    { href: "/", label: "Home" },
    { href: "/services", label: "Services" },
    { href: "/builder", label: "Configurator" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Get a quote" },
  ] as const,
  // Grouped link columns for the footer. Same single-source rule as `nav`:
  // edit here, not in the component.
  footerNav: [
    {
      label: "Company",
      links: [
        { href: "/services", label: "Services" },
        { href: "/about", label: "About" },
        { href: "/contact", label: "Get a quote" },
        { href: "/privacy", label: "Privacy" },
        { href: "/terms", label: "Terms" },
      ],
    },
    {
      label: "Configurator",
      links: [
        { href: "/builder", label: "Builder" },
        { href: "/parts", label: "All parts" },
        { href: "/guides", label: "Guides" },
        { href: "/builds", label: "Completed builds" },
        { href: "/watchlist", label: "Watchlist" },
      ],
    },
  ] as const,
  social: [
    { label: "Instagram", href: "https://www.instagram.com/trophysim", icon: "instagram" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/trophy-sim-solutions/", icon: "linkedin" },
  ] as { label: string; href: string; icon: "instagram" | "linkedin" }[],
} as const;

export type SiteConfig = typeof site;
