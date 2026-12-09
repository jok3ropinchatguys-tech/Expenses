"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { PublicFee } from "@/lib/types";
import { formatDate, formatMoney } from "@/lib/format";

/**
 * Makes a price tappable: opens a modal with the full fee details and highlights the amount.
 * Works inside links (stops the link from navigating) and with keyboard (Enter / Space).
 */
export function FeeButton({ fee, course, children, className = "" }: { fee: PublicFee; course: { slug: string; title: string }; children: ReactNode; className?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (fee.kind !== "exact" && fee.kind !== "starting") return <>{children}</>;
  const show = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dlg.current?.showModal();
    setOpen(true);
  };
  const close = () => { dlg.current?.close(); setOpen(false); };
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={`Fee details for ${course.title}`}
        onClick={show}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && show(e)}
        className={`cursor-pointer rounded-md underline decoration-dotted decoration-accent underline-offset-4 transition-shadow hover:bg-[#e6f0fd] focus-visible:bg-[#e6f0fd] ${open ? "bg-[#cfe1fa] shadow-[0_0_0_4px_rgba(47,128,237,0.35)]" : ""} ${className}`}
      >
        {children}
      </span>
      {mounted && createPortal(
      <dialog
        ref={dlg}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dlg.current && close()}
        aria-label={`Fee details: ${course.title}`}
        className="fee-dialog m-auto w-[min(92vw,26rem)] rounded-2xl border border-rule bg-white p-0 text-ink shadow-[0_30px_80px_-20px_rgba(16,36,62,0.5)]"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-brand">Fee details</p>
            <button type="button" onClick={close} aria-label="Close" className="rounded-md p-1 text-navy hover:bg-surface"><X size={20} /></button>
          </div>
          <h2 className="mt-1 !text-xl">{course.title}</h2>
          <div className="fee-glow mt-4 rounded-xl border border-accent bg-[#eef5ff] p-4">
            {fee.kind === "starting" && <p className="text-sm font-semibold text-muted">Starting from</p>}
            <p className="num font-display text-4xl font-extrabold text-navy">{formatMoney(fee.amount, fee.currency)}</p>
            {fee.originalAmount != null && <p className="num text-muted"><span className="sr-only">Original price </span><s>{formatMoney(fee.originalAmount, fee.currency)}</s></p>}
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {fee.offerEndsOn && <li><strong className="text-navy">Offer valid until:</strong> {formatDate(fee.offerEndsOn)}</li>}
            {fee.paymentInfo && <li><strong className="text-navy">Payment:</strong> {fee.paymentInfo}</li>}
            {fee.note && <li className="text-muted">{fee.note}</li>}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/contact?course=${course.slug}`} className="btn btn-primary !rounded-md">Enquire about this course</Link>
            <Link href={`/courses/${course.slug}`} className="btn btn-secondary !rounded-md">Course details</Link>
          </div>
        </div>
      </dialog>,
      document.body)}
    </>
  );
}
