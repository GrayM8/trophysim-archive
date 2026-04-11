"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "@/components/motion/reveal";

const faqs = [
  {
    q: "Do I need to know what I want before I reach out?",
    a: "No. Most clients arrive with a budget and a vague picture. The discovery call exists exactly to translate that into a clear, configured proposal — that's our job.",
  },
  {
    q: "How long does an install take?",
    a: "A typical single-rig install runs one to two days on-site, depending on rig complexity, monitor configuration, and how much PC build work is involved. Multi-rig and enterprise installs are scoped per project.",
  },
  {
    q: "What hardware brands do you work with?",
    a: "We're brand-agnostic. We recommend whatever fits your goals and budget — direct-drive wheelbases, pedals, rigs, and software from the major sim racing manufacturers. We'll explain trade-offs in plain language.",
  },
  {
    q: "Where do you offer service?",
    a: "TrophySim is based in Texas and serves Texas markets directly. For commercial multi-rig and enterprise work, we travel — get in touch with your location and we'll scope it.",
  },
  {
    q: "How do payments work?",
    a: "Hardware costs are typically paid upfront on quote acceptance, since we're sourcing components on your behalf. Installation, calibration, and project fees are billed separately — full breakdown lives in the proposal.",
  },
  {
    q: "Do you support clients after install?",
    a: "Yes. Every package includes a 30-day check-in. Beyond that, we offer ongoing tuning, hardware upgrades, and (for enterprise clients) maintenance plans.",
  },
];

export function Faq() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-4xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">FAQ</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Questions worth answering up front.
          </h2>
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <Accordion className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-lg font-medium">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
