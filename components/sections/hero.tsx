"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-background via-background to-secondary/40">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-[radial-gradient(ellipse_at_top,_var(--color-gold)/15%_0%,_transparent_60%)]" />
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-24 md:py-32">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="label-spaced text-gold"
        >
          Trophy Sim Solutions · Sim racing, done right
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.7,
            delay: 0.1,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="font-display text-5xl font-semibold leading-[0.95] tracking-tight md:text-7xl"
        >
          Championship standard,
          <br />
          <span className="text-gold">delivered</span>.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.7,
            delay: 0.2,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="max-w-2xl text-lg text-muted-foreground md:text-xl"
        >
          We design, source, install, and calibrate professional sim racing
          systems for enthusiasts and enterprise clients. One call. One team.
          One rig built to spec — and dialed in before we leave.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.7,
            delay: 0.3,
            ease: [0.22, 1, 0.36, 1],
          }}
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
              "h-12 px-6 text-base",
            )}
          >
            See what we build
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
