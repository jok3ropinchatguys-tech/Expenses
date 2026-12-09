"use client";
import { motion, useInView, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode, RefObject } from "react";

type Tag = "div" | "h2" | "p" | "span" | "section" | "li";

/** Reveals its children when the referenced container scrolls into view; instant for reduced-motion users. */
export function TimelineContent({
  as = "div",
  animationNum,
  timelineRef,
  customVariants,
  className,
  children,
}: {
  as?: Tag;
  animationNum: number;
  timelineRef: RefObject<HTMLElement | null>;
  customVariants: Variants;
  className?: string;
  children?: ReactNode;
}) {
  const inView = useInView(timelineRef, { once: true, margin: "-8% 0px" });
  const reduced = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp custom={animationNum} variants={customVariants} initial={reduced ? "visible" : "hidden"} animate={inView || reduced ? "visible" : "hidden"} className={className}>
      {children}
    </Comp>
  );
}
