"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Perspective "flip-up" reveal for list items. Content is always present in the server HTML;
 * the effect only arms after hydration, for items below the fold, and never for reduced motion.
 */
export function Reveal3D({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setState("hidden");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setState("shown");
        io.disconnect();
      }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <li
      ref={ref}
      className={className}
      style={
        state === "idle"
          ? undefined
          : {
              transformOrigin: "50% 0%",
              transform: state === "hidden" ? "perspective(900px) rotateX(-16deg) translateY(18px)" : "perspective(900px) rotateX(0) translateY(0)",
              opacity: state === "hidden" ? 0 : 1,
              transition: `transform 600ms cubic-bezier(.2,.7,.2,1) ${delay}ms, opacity 500ms ease ${delay}ms`,
            }
      }
    >
      {children}
    </li>
  );
}
