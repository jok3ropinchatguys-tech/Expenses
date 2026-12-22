"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/lib/testimonials";

const SQRT_5000 = Math.sqrt(5000);

function Card({ position, t, onMove, size, sample }: { position: number; t: Testimonial & { key: number }; onMove: (n: number) => void; size: number; sample: boolean }) {
  const center = position === 0;
  const initials = t.by.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <button
      type="button"
      onClick={() => onMove(position)}
      aria-label={center ? undefined : `Show review by ${t.by}`}
      className={cn("absolute left-1/2 top-1/2 cursor-pointer border-2 p-7 text-left transition-all duration-500 ease-in-out", center ? "z-10 border-navy bg-navy text-white" : "z-0 border-rule bg-white text-ink hover:border-accent")}
      style={{
        width: size,
        height: size,
        clipPath: "polygon(50px 0%, calc(100% - 50px) 0%, 100% 50px, 100% 100%, calc(100% - 50px) 100%, 50px 100%, 0 100%, 0 0)",
        transform: `translate(-50%, -50%) translateX(${(size / 1.5) * position}px) translateY(${center ? -65 : position % 2 ? 15 : -15}px) rotate(${center ? 0 : position % 2 ? 2.5 : -2.5}deg)`,
        boxShadow: center ? "0 8px 0 4px #d4b483" : "none",
      }}
    >
      <span aria-hidden="true" className="absolute block origin-top-right rotate-45 bg-rule" style={{ right: -2, top: 48, width: SQRT_5000, height: 2 }} />
      <span aria-hidden="true" className={cn("mb-4 grid h-14 w-12 place-content-center font-display text-lg font-extrabold", center ? "bg-accent text-[#111827]" : "bg-surface text-brand")}>{initials}</span>
      <span className={cn("block text-base font-medium sm:text-xl", center ? "text-white" : "text-navy")}>“{t.quote}”</span>
      <span className={cn("absolute bottom-7 left-7 right-7 text-sm italic", center ? "text-white/80" : "text-muted")}>
        — {t.by}, {t.role}{sample ? " (sample)" : ""}
      </span>
    </button>
  );
}

export function StaggerTestimonials({ items, sample = false }: { items: Testimonial[]; sample?: boolean }) {
  const [size, setSize] = useState(340);
  const [list, setList] = useState(() => items.map((t) => ({ ...t, key: t.id })));
  const move = (steps: number) => {
    const next = [...list];
    if (steps > 0) for (let i = steps; i > 0; i--) { const it = next.shift(); if (!it) return; next.push({ ...it, key: Math.random() }); }
    else for (let i = steps; i < 0; i++) { const it = next.pop(); if (!it) return; next.unshift({ ...it, key: Math.random() }); }
    setList(next);
  };
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const upd = () => setSize(mq.matches ? 340 : 280);
    upd();
    mq.addEventListener("change", upd);
    return () => mq.removeEventListener("change", upd);
  }, []);
  const btn = "flex h-12 w-12 items-center justify-center border-2 border-navy bg-white text-navy transition-colors hover:bg-navy hover:text-white";
  return (
    <div className="relative w-full overflow-hidden" style={{ height: 520 }} role="region" aria-label="Student reviews">
      {list.map((t, i) => (
        <Card key={t.key} t={t} sample={sample} onMove={move} size={size} position={list.length % 2 ? i - (list.length + 1) / 2 : i - list.length / 2} />
      ))}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        <button onClick={() => move(-1)} className={btn} aria-label="Previous review"><ChevronLeft /></button>
        <button onClick={() => move(1)} className={btn} aria-label="Next review"><ChevronRight /></button>
      </div>
    </div>
  );
}
