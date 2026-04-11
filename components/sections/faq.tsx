"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "@/components/motion/reveal";
import { faqs } from "@/lib/faq";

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
              <AccordionItem key={f.question} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-lg font-medium">
                  {f.question}
                </AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                  {f.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
