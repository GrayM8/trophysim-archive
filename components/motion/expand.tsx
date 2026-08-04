"use client";

import { AnimatePresence, motion } from "framer-motion";

/**
 * House expand/collapse: any show/hide UI animates up/down instead of
 * popping (per Gray — subtle motion is part of the site's quality feel).
 * Height 0↔auto + opacity on the shared ease. `initial={false}` so content
 * visible on first render doesn't animate in.
 */
export function Expand({
  show,
  children,
  className = "",
}: {
  show: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
