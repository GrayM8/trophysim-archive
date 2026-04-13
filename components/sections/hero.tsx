"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-hidden bg-background text-foreground">
      {/* Lower-left glow — warm wash behind the CTA area */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-[900px] -left-[900px] -z-10 h-[1800px] w-[1800px] rounded-full bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.85)_0%,rgba(250,247,239,0)_60%)] dark:bg-[radial-gradient(circle_at_center,rgba(250,247,239,0.20)_0%,rgba(250,247,239,0)_60%)]"
      />

      {/* Hero rig — light mode (white bg WebP) */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-12 right-8 hidden aspect-[3/2] w-[52%] max-w-[680px] animate-fade-in [animation-delay:0.4s] [animation-fill-mode:backwards] md:block dark:hidden"
        style={{
          backgroundImage: "url(/hero-rig-white-bg.webp)",
          backgroundSize: "contain",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
      {/* Hero rig — dark mode (transparent PNG) */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-12 right-8 hidden aspect-[3/2] w-[52%] max-w-[680px] animate-fade-in [animation-delay:0.4s] [animation-fill-mode:backwards] dark:md:block"
        style={{
          backgroundImage: "url(/hero-rig.png)",
          backgroundSize: "contain",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-10 px-6 py-24 md:py-32">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="label-spaced text-gold"
        >
          Trophy Sim Solutions · Sim racing, done right
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease }}
          className="font-display text-6xl font-semibold leading-[0.92] tracking-tight md:text-8xl"
        >
          Championship standard,
          <br />
          <DeliveredWord />.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease }}
          className="max-w-2xl text-lg text-muted-foreground md:text-xl"
        >
          We design, source, install, and calibrate professional sim racing
          systems for enthusiasts and enterprise clients. One call. One team.
          One rig built to spec — and dialed in before we leave.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease }}
          className="flex flex-wrap items-center gap-3"
        >
          <Link
            href="/contact"
            className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
          >
            Get a quote
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/services"
            className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-sm border border-border px-8 text-base font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
          >
            <span className="absolute inset-y-0 left-0 w-0 bg-gold/10 transition-all group-hover:w-full" />
            <span className="relative">See what we build</span>
          </Link>
        </motion.div>
      </div>

      {/* Scroll cue — bottom-center, fades in last, gentle bob */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 1.1, ease }}
        className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-muted-foreground/50"
      >
        <span className="label-spaced text-[10px]">Scroll</span>
        <motion.span
          animate={{ y: [0, 6, 0] }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <ChevronDown className="size-4" />
        </motion.span>
      </motion.div>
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
