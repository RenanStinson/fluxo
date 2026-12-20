"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation, stagger, type Variants } from "motion/react";
import * as m from "motion/react-m";

/** Loads only the DOM animation features and honours the visitor's reduced-motion preference. */
export function LandingMotion({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>{children}</LazyMotion>
    </MotionConfig>
  );
}

const ease = [0.22, 1, 0.36, 1] as const;

const rise: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
};

const group: Variants = {
  hidden: {},
  visible: { transition: { delayChildren: stagger(0.08) } },
};

type BlockProps = { children: ReactNode; className?: string };

/** Fades a block in when it first enters the viewport. */
export function Reveal({ children, className }: BlockProps) {
  return (
    <m.div className={className} variants={rise} initial="hidden" whileInView="visible"
      viewport={{ once: true, amount: 0.25 }}>
      {children}
    </m.div>
  );
}

/** Reveals its `RevealItem` children one after another. */
export function RevealGroup({ children, className, onLoad = false }: BlockProps & { onLoad?: boolean }) {
  const trigger = onLoad ? { animate: "visible" } : { whileInView: "visible", viewport: { once: true, amount: 0.2 } };
  return <m.div className={className} variants={group} initial="hidden" {...trigger}>{children}</m.div>;
}

export function RevealItem({ children, className }: BlockProps) {
  return <m.div className={className} variants={rise}>{children}</m.div>;
}

/** Keeps the hero summary gently floating and tilts it toward the pointer on hover. */
export function FloatingCard({ children, className }: BlockProps) {
  return (
    <m.div className={className} initial={{ opacity: 0, y: 32, rotate: 0 }}
      animate={{ opacity: 1, y: [0, -10, 0], rotate: -4 }}
      transition={{ opacity: { duration: 0.6 }, rotate: { duration: 0.8, ease },
        y: { duration: 7, ease: "easeInOut", repeat: Infinity, delay: 0.8 } }}
      whileHover={{ rotate: 0, scale: 1.02 }}>
      {children}
    </m.div>
  );
}

/** Raises a tile slightly on hover. */
export function Lift({ children, className }: BlockProps) {
  return <m.div className={className} whileHover={{ y: -6 }}
    transition={{ type: "spring", stiffness: 300, damping: 22 }}>{children}</m.div>;
}

/** Draws the illustrative balance line as the chart scrolls into view. */
export function DrawnPath({ d, className }: { d: string; className?: string }) {
  return <m.path d={d} className={className} initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }}
    viewport={{ once: true, amount: 0.6 }} transition={{ duration: 1.4, ease }} />;
}
