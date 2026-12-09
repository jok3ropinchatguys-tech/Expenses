"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Fades and lifts its content in when it scrolls into view. Always visible without JS or with reduced motion. */
export function FadeIn({ children, delay = 0, className = "", as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"visible" | "hidden" | "shown">("visible");
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already on screen
    setState("hidden");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState("shown"); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const style = { transitionDelay: state === "shown" ? `${delay}ms` : "0ms" };
  const cls = `${className} transition-[opacity,transform] duration-700 ease-out ${state === "hidden" ? "translate-y-8 opacity-0" : "translate-y-0 opacity-100"}`;
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={cls} style={style}>
      {children}
    </Tag>
  );
}
