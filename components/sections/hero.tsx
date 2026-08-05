"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ChevronDown } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

const proofPoints = [
  "Consultation first",
  "Hardware sourced for the build",
  "Installed and calibrated on-site",
];

const specHighlights = [
  { value: "01", label: "Consult" },
  { value: "02", label: "Source" },
  { value: "03", label: "Install" },
  { value: "04", label: "Tune" },
];

export function Hero() {
  return (
    <section className="relative isolate min-h-[calc(100svh-4rem)] overflow-hidden bg-carbon text-white">
      <div
        aria-hidden
        className="absolute inset-0 -z-30 bg-cover bg-center opacity-30"
        style={{ backgroundImage: "url(/gal_05.JPG)" }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgba(17,17,17,0.97)_0%,rgba(17,17,17,0.86)_42%,rgba(17,17,17,0.62)_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-64 top-1/2 -z-10 h-[720px] w-[720px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.16)_0%,rgba(250,247,239,0)_64%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-carbon to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
      />

      <div className="mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-[0.88fr_1.12fr] md:py-20 lg:gap-16">
        <div className="relative z-10 min-w-0 max-w-[calc(100vw-3rem)] md:max-w-3xl">
          <span className="label-spaced text-gold">
            Trophy Sim Solutions
          </span>

          <h1 className="mt-5 max-w-full font-display text-5xl font-semibold leading-[0.95] tracking-tight text-white md:max-w-4xl md:text-7xl">
            Turnkey racing simulators, <DeliveredWord />.
          </h1>

          <p className="mt-6 max-w-full text-lg leading-relaxed text-white/72 md:max-w-2xl md:text-xl">
            We specify, source, install, and calibrate premium sim rigs for
            homes, offices, clubs, and event spaces.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/contact"
              className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
            >
              Get a quote
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/services"
              className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-sm border border-white/24 px-8 text-base font-medium uppercase tracking-[0.12em] text-white/86 transition-colors hover:border-gold hover:text-white"
            >
              <span className="absolute inset-y-0 left-0 w-0 bg-white/10 transition-all group-hover:w-full" />
              <span className="relative">Explore builds</span>
            </Link>
          </div>

          <ul className="mt-8 grid max-w-full gap-3 text-sm text-white/72 sm:grid-cols-3">
            {proofPoints.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-gold" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 mx-auto hidden w-full min-w-0 max-w-2xl md:block">
          <div className="relative aspect-[1.05] min-h-[360px] overflow-hidden rounded-sm border border-white/14 bg-white/[0.035] shadow-[0_32px_90px_rgba(0,0,0,0.45)] backdrop-blur-sm">
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.13)_0%,rgba(255,255,255,0.02)_42%,rgba(186,117,23,0.08)_100%)]"
            />
            <div
              aria-hidden
              className="absolute inset-x-8 top-8 flex justify-between border-t border-white/14 pt-3 text-[10px] uppercase tracking-[0.28em] text-white/38"
            >
              <span>Spec</span>
              <span>Track-ready</span>
            </div>
            <Image
              src="/hero-rig.png"
              alt="Premium sim racing cockpit with direct-drive wheel, pedals, racing seat, and display."
              width={900}
              height={600}
              priority
              className="absolute bottom-[12%] left-1/2 w-[118%] max-w-none -translate-x-1/2 object-contain drop-shadow-[0_28px_36px_rgba(0,0,0,0.62)] md:bottom-[10%] md:w-[124%]"
            />
            <div className="absolute inset-x-8 bottom-8 grid grid-cols-4 border border-white/12 bg-carbon/76 backdrop-blur-md">
              {specHighlights.map((item) => (
                <div
                  key={item.value}
                  className="border-r border-white/10 px-3 py-4 last:border-r-0"
                >
                  <div className="font-display text-xl font-semibold text-gold">
                    {item.value}
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/58">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-6 hidden flex-col items-center gap-2 text-white/40 md:flex"
      >
        <span className="label-spaced text-[10px]">Scroll</span>
        <span className="animate-bounce">
          <ChevronDown className="size-4" />
        </span>
      </div>
    </section>
  );
}

/**
 * "delivered" — the gold accent word with a hand-drawn SVG underline that
 * draws in after the headline lands. Uses a single bowed quadratic bezier.
 */
function DeliveredWord() {
  return (
    <span className="relative inline-block text-gold">
      delivered
      <svg
        aria-hidden
        viewBox="0 0 300 14"
        preserveAspectRatio="none"
        className="absolute left-0 right-0 -bottom-[0.18em] h-[0.18em] w-full overflow-visible"
      >
        <motion.path
          d="M 4 11 Q 150 1 296 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, delay: 0.85, ease }}
        />
      </svg>
    </span>
  );
}
