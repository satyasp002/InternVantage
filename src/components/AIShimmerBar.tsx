"use client";

import { AnimatePresence, motion } from "framer-motion";

interface AIShimmerBarProps {
  active: boolean;
  label?: string;
  dark?: boolean;
}

export function AIShimmerBar({
  active,
  label = "SYNTHESIZING VERIFIED RECORDS...",
  dark = true,
}: AIShimmerBarProps) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="w-full"
        >
          <div className="h-[2px] w-full together-gradient-bar animate-together-shimmer" />
          <div
            className={`px-4 py-1.5 flex items-center gap-2 border-b ${
              dark
                ? "bg-surface-dark-soft border-hairline-dark text-accent-mint"
                : "bg-zinc-50 border-hairline text-ink"
            }`}
          >
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent-orange animate-pulse" />
            <span className="mono-eyebrow">{label}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
