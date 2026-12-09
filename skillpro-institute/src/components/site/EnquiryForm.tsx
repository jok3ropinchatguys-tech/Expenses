"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitEnquiry, type EnquiryState } from "@/app/(site)/contact/actions";

const initial: EnquiryState = { ok: false };

export function EnquiryForm({ courses, defaultCourseId, defaultMessage, notice }: { courses: { id: string; title: string }[]; defaultCourseId?: string; defaultMessage?: string; notice?: string }) {
  const [state, action, pending] = useActionState(submitEnquiry, initial);
  const v = state.values ?? {};
  const e = state.errors ?? {};
  const err = (k: string) => (e[k] ? <p id={`${k}-err`} className="err">{e[k]}</p> : null);
  const aria = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined }) as const;

  return (
    <form action={action} noValidate className="space-y-5" aria-label="Enquiry form">
      {state.message && (
        <p role="alert" className="border-l-4 border-danger bg-[#fdf1f0] px-4 py-3 font-semibold text-danger">{state.message}</p>
      )}
      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div>
        <label htmlFor="name" className="label">Your name</label>
        <input id="name" name="name" className="field" autoComplete="name" required defaultValue={v.name} {...aria("name")} />
        {err("name")}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className="label">Phone number</label>
          <input id="phone" name="phone" type="tel" inputMode="tel" className="field num" autoComplete="tel" required defaultValue={v.phone} {...aria("phone")} />
          {err("phone")}
        </div>
        <div>
          <label htmlFor="email" className="label">Email <span className="font-normal text-muted">(optional)</span></label>
          <input id="email" name="email" type="email" className="field" autoComplete="email" defaultValue={v.email} {...aria("email")} />
          {err("email")}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="courseId" className="label">Course of interest</label>
          <select id="courseId" name="courseId" className="field" defaultValue={v.courseId ?? defaultCourseId ?? ""}>
            <option value="">Not sure yet</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="contactMethod" className="label">Preferred contact method</label>
          <select id="contactMethod" name="contactMethod" className="field" defaultValue={v.contactMethod ?? "phone"}>
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="message" className="label">Message <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="message" name="message" rows={4} className="field" defaultValue={v.message ?? defaultMessage} {...aria("message")} />
      </div>
      <div>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consent" className="mt-1.5 h-5 w-5 shrink-0 accent-[#1557b0]" required {...aria("consent")} />
          <span className="text-[0.95rem]">I agree that Skill Pro Institute may contact me about this enquiry, as described in the <Link href="/privacy-policy">privacy policy</Link>.</span>
        </label>
        {err("consent")}
        {notice && <p className="hint mt-2">{notice}</p>}
      </div>
      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={pending || process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1"}>
        {process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1" ? "Sending disabled in preview" : pending ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
