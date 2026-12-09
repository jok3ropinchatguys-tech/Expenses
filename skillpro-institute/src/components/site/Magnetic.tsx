"use client";

import { useRef, type ReactNode } from "react";

/** Wraps a button so it drifts slightly toward the pointer. */
export function Magnetic({ children, className = "", pull = 0.25 }: { children: ReactNode; className?: string; pull?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const ok = () => window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;
  return (
    <span
      ref={ref}
      className={`inline-block transition-transform duration-200 ease-out ${className}`}
      onPointerMove={(e) => {
        if (!ok() || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.transform = `translate(${((e.clientX - (r.left + r.width / 2)) * pull).toFixed(1)}px, ${((e.clientY - (r.top + r.height / 2)) * pull).toFixed(1)}px)`;
      }}
      onPointerLeave={() => ref.current && (ref.current.style.transform = "")}
    >
      {children}
    </span>
  );
}
