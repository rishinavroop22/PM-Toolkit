"use client";

import { motion } from "motion/react";

/** Page transition (SPEC §8): fade + 8px rise, 250ms easeOut. Re-mounts on every module navigation. */
export default function ModuleTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
