"use client";

import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export const outclassSpring = { type: "spring", stiffness: 430, damping: 30 } as const;

export function OutclassMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={outclassSpring}>{children}</MotionConfig>;
}

export function SpringIn({ children, className }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0.45, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}
