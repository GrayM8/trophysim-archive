"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-hidden bg-carbon text-white">
      {/* Atmospheric gold glow — drifts upper-left, like a low sun */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-40 -z-10 h-[820px] w-[820px] rounded-full bg-[radial-gradient(circle_at_center,rgba(186,117,23,0.26)_0%,rgba(186,117,23,0)_60%)]"
      />
      {/* Counter-glow — bottom-right, dimmer, balances the diagonal */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-60 -right-40 -z-10 h-[760px] w-[760px] rounded-full bg-[radial-gradient(circle_at_center,rgba(186,117,23,0.14)_0%,rgba(186,117,23,0)_60%)]"
      />

      {/* Hero rig photo — black bg vanishes via mix-blend-mode: lighten */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, delay: 0.4, ease }}
        className="pointer-events-none absolute bottom-0 right-0 hidden w-[52%] max-w-[680px] md:block"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 25%), linear-gradient(to top, black 20%, transparent 92%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 25%), linear-gradient(to top, black 20%, transparent 92%)",
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      >
        <Image
          src="/hero-rig.png"
          alt=""
          width={900}
          height={600}
          className="h-auto w-full mix-blend-lighten opacity-75"
          priority
        />
      </motion.div>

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
          className="max-w-2xl text-lg text-white/70 md:text-xl"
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
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 bg-gold px-6 text-base text-white hover:bg-gold-soft",
            )}
          >
            Get a quote
            <ArrowRight className="ml-1 size-4" />
          </Link>
          <Link
            href="/services"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-12 border-white/20 bg-transparent px-6 text-base text-white hover:bg-white/10 hover:text-white",
            )}
          >
            See what we build
          </Link>
        </motion.div>
      </div>

      {/* Scroll cue — bottom-center, fades in last, gentle bob */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 1.1, ease }}
        className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-white/40"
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
 * draws in after the headline lands. Uses a slightly wavy quadratic bezier
 * so it reads as gestural, not a hairline rule.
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
