export const site = {
  name: "TrophySim",
  legalName: "Trophy Sim Solutions LLC",
  tagline: "Championship standard, delivered.",
  description:
    "TrophySim designs, sources, installs, and calibrates professional sim racing systems for motorsport teams, training facilities, and enterprise clients.",
  url: "https://trophysim.com",
  domains: {
    primary: "trophysim.com",
    feeder: "trophysimsolutions.com",
  },
  email: {
    contact: "hello@trophysim.com",
    founders: ["mark@trophysim.com", "gray@trophysim.com"],
  },
  nav: [
    { href: "/", label: "Home" },
    { href: "/services", label: "Services" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Get a quote" },
  ] as const,
  social: [] as { label: string; href: string }[],
} as const;

export type SiteConfig = typeof site;
