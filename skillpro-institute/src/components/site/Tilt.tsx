"use client";

import { useRef, type ReactNode } from "react";

/** Gentle 3D tilt that follows the pointer. Disabled for touch and reduced-motion visitors. */
export function Tilt({ children, className = "", max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const ok = () => window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;
  return (
    <div style={{ perspective: "900px" }} className={className}>
      <div
        ref={ref}
        className="group relative h-full transition-transform duration-150 ease-out [transform-style:preserve-3d] will-change-transform"
        onPointerMove={(e) => {
          if (!ok() || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          ref.current.style.transform = `rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateZ(0)`;
          ref.current.style.setProperty("--sx", `${(x + 0.5) * 100}%`);
          ref.current.style.setProperty("--sy", `${(y + 0.5) * 100}%`);
        }}
        onPointerLeave={() => ref.current && (ref.current.style.transform = "")}
      >
        {children}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100" style={{ background: "radial-gradient(circle at var(--sx,50%) var(--sy,50%), rgba(47,128,237,0.10), transparent 55%)" }} />
      </div>
    </div>
  );
}
