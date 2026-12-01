export const site = {
  name: "TrophySim",
  legalName: "Trophy Sim Solutions LLC",
  tagline: "Championship standard, delivered.",
  description:
    "TrophySim designs, sources, installs, and calibrates professional sim racing systems for motorsport teams, training facilities, and enterprise clients.",
  /** ARCHIVE: the site is a frozen demo served at this address. */
  url: "https://trophysim.graymarshall.dev",
  domains: {
    primary: "trophysim.com",
    feeder: "trophysimsolutions.com",
  },
  /**
   * ARCHIVE: there are deliberately NO email addresses or social links here.
   * The old inboxes are not monitored, and mail to a retired domain can end
   * up with a stranger — so they are gone from all UI and structured data,
   * not just hidden.
   */
  archive: {
    closedLabel: "November 2026",
    frozenAsOf: "Nov 30, 2026",
  },
  nav: [
    { href: "/", label: "Home" },
    { href: "/services", label: "Services" },
    { href: "/builder", label: "Configurator" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ] as const,
  // Grouped link columns for the footer. Same single-source rule as `nav`:
  // edit here, not in the component.
  footerNav: [
    {
      label: "Company",
      links: [
        { href: "/services", label: "Services" },
        { href: "/about", label: "About" },
        { href: "/contact", label: "Contact" },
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
      ],
    },
  ] as const,
} as const;

export type SiteConfig = typeof site;
