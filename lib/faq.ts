/**
 * Canonical FAQ data. Imported by both the FAQ section component (renders
 * the visible accordion) and the services page (emits FAQPage JSON-LD).
 * Keep questions and answers in plain text — no HTML — so the schema and
 * the rendered version stay in sync.
 */
export type FaqEntry = {
  question: string;
  answer: string;
};

export const faqs: FaqEntry[] = [
  {
    question: "Do I need to know what I want before I reach out?",
    answer:
      "No. Most clients arrive with a budget and a vague picture. The discovery call exists exactly to translate that into a clear, configured proposal — that's our job.",
  },
  {
    question: "How long does an install take?",
    answer:
      "A typical single-rig install runs one to two days on-site, depending on rig complexity, monitor configuration, and how much PC build work is involved. Multi-rig and enterprise installs are scoped per project.",
  },
  {
    question: "What hardware brands do you work with?",
    answer:
      "We're brand-agnostic. We recommend whatever fits your goals and budget — direct-drive wheelbases, pedals, rigs, and software from the major sim racing manufacturers. We'll explain trade-offs in plain language.",
  },
  {
    question: "Where do you offer service?",
    answer:
      "TrophySim is based in Texas and serves Texas markets directly. For commercial multi-rig and enterprise work, we travel — get in touch with your location and we'll scope it.",
  },
  {
    question: "How do payments work?",
    answer:
      "Hardware costs are typically paid upfront on quote acceptance, since we're sourcing components on your behalf. Installation, calibration, and project fees are billed separately — full breakdown lives in the proposal.",
  },
  {
    question: "Do you support clients after install?",
    answer:
      "Yes. Every package includes a 30-day check-in. Beyond that, we offer ongoing tuning, hardware upgrades, and (for enterprise clients) maintenance plans.",
  },
];
