"use client";

import { useRef, type ReactNode } from "react";

/** A soft blue light that follows the pointer across the section (hover-capable devices only). */
export function Spotlight({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={`relative ${className}`}
      onPointerMove={(e) => {
        if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
        ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
        ref.current.style.setProperty("--sl", "1");
      }}
      onPointerLeave={() => ref.current?.style.setProperty("--sl", "0")}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 transition-opacity duration-300" style={{ opacity: "var(--sl,0)", background: "radial-gradient(420px circle at var(--mx,50%) var(--my,50%), rgba(47,128,237,0.16), transparent 70%)" }} />
      {children}
    </div>
  );
}
