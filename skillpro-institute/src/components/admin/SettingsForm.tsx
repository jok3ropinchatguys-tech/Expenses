"use client";
/* eslint-disable @next/next/no-img-element -- admin previews of just-uploaded files */

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveSettings, type SettingsState } from "@/app/admin/_actions/settings";
import type { SiteSettings } from "@/lib/types";
import { Field, SettingsMessage, describe } from "./fields";

export function SettingsForm({ s, logoUrl }: { s: SiteSettings; logoUrl?: string }) {
  const [state, action, pending] = useActionState(saveSettings, {} as SettingsState);
  const [items, setItems] = useState(s.whyLearn.items);
  const e = state.errors ?? {};
  const t = (id: string, label: string, def: string, opts: { hint?: string; optional?: boolean; rows?: number; type?: string } = {}) => (
    <Field id={id} label={label} hint={opts.hint} optional={opts.optional} error={e[id]}>
      {opts.rows ? (
        <textarea id={id} name={id} rows={opts.rows} className="field" defaultValue={def} {...describe(id, e[id], opts.hint)} />
      ) : (
        <input id={id} name={id} type={opts.type ?? "text"} className="field" defaultValue={def} {...describe(id, e[id], opts.hint)} />
      )}
    </Field>
  );
  const section = (title: string, children: React.ReactNode) => (
    <fieldset className="space-y-4 border border-rule bg-white p-5"><legend className="px-1 font-display text-base font-bold text-navy">{title}</legend>{children}</fieldset>
  );
  return (
    <form action={action} className="mt-6 space-y-6" noValidate encType="multipart/form-data">
      <input type="hidden" name="whyItems" value={JSON.stringify(items)} />
      <SettingsMessage ok={state.ok} message={state.message} />
      {section("Institute", <>
        {t("instituteName", "Official institute name", s.instituteName)}
        {t("shortName", "Short name (header and footer wordmark)", s.shortName)}
        {t("tagline", "Tagline", s.tagline, { optional: true })}
        {t("description", "Concise factual description", s.description, { rows: 3, hint: "Reused in structured data and search results. Keep it accurate and consistent with other listings." })}
        {t("siteUrl", "Website address", s.siteUrl, { hint: "e.g. https://skillproinstitute.com" })}
        <div>
          <p className="label">Logo</p>
          {logoUrl && <div className="mb-2 flex items-center gap-4"><img src={logoUrl} alt="Current logo" className="h-14 w-auto border border-rule" /><label className="flex items-center gap-2 text-sm font-semibold text-danger"><input type="checkbox" name="removeLogo" /> Remove custom logo</label></div>}
          <input name="logo" type="file" accept="image/webp,image/jpeg,image/png" className="field !p-2" aria-label="Upload logo" />
          {e.logo && <p className="err">{e.logo}</p>}
          <p className="hint">Without an upload the built-in Skill Pro mark is used. Use a WebP or PNG with a transparent background if possible.</p>
        </div>
        {t("logoAlt", "Logo alt text", s.logo?.alt ?? "", { optional: true })}
      </>)}
      {section("Contact", <>
        <div className="grid gap-4 sm:grid-cols-2">{t("phone", "Phone", s.phone)}{t("phoneSecondary", "Second phone", s.phoneSecondary, { optional: true })}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          {t("whatsapp", "WhatsApp number", s.whatsapp, { optional: true, hint: "Country code and number, e.g. 917397535538. Leave empty to hide WhatsApp links." })}
          {t("email", "Email", s.email)}
        </div>
        {t("hours", "Business hours", s.hours, { rows: 3, optional: true, hint: "Leave empty to hide. One line per row." })}
      </>)}
      {section("Address", <>
        {t("addressLine", "Address", s.addressLine)}
        <div className="grid gap-4 sm:grid-cols-2">{t("city", "City", s.city)}{t("state", "State", s.state)}{t("postalCode", "PIN code", s.postalCode)}{t("country", "Country", s.country)}</div>
        {t("mapsUrl", "Google Maps link", s.mapsUrl, { optional: true })}
        {t("mapsEmbedUrl", "Google Maps embed URL", s.mapsEmbedUrl, { optional: true, hint: "From Google Maps → Share → Embed a map; use the src address (https://www.google.com/maps/embed?…)." })}
      </>)}
      {section("Social profiles", <div className="grid gap-4 sm:grid-cols-2">
        {t("facebook", "Facebook", s.social.facebook, { optional: true })}{t("instagram", "Instagram", s.social.instagram, { optional: true })}{t("youtube", "YouTube", s.social.youtube, { optional: true })}{t("linkedin", "LinkedIn", s.social.linkedin, { optional: true })}{t("x", "X (Twitter)", s.social.x, { optional: true })}
      </div>)}
      {section("Homepage", <>
        {t("heroEyebrow", "Hero eyebrow line", s.hero.eyebrow, { optional: true })}
        {t("heroTitle", "Hero headline", s.hero.title)}
        {t("heroSummary", "Hero summary", s.hero.summary, { rows: 3 })}
        <div className="grid gap-4 sm:grid-cols-2">{t("heroPrimaryCta", "Primary button label", s.hero.primaryCta)}{t("heroSecondaryCta", "Secondary button label", s.hero.secondaryCta)}</div>
        {t("announcementText", "Announcement strip text", s.announcement.text, { optional: true })}
        <label className="flex items-center gap-3 font-semibold text-navy"><input type="checkbox" name="announcementShow" defaultChecked={s.announcement.show} className="h-5 w-5 accent-[#1557b0]" /> Show the announcement strip</label>
      </>)}
      {section("Why learn here", <>
        <p className="hint">Only factual points the institute has approved. An empty list hides the section.</p>
        {t("whyTitle", "Section heading", s.whyLearn.title)}
        {items.map((it, i) => (
          <div key={it.id} className="space-y-2 border border-rule p-3">
            <label className="label" htmlFor={`wt-${it.id}`}>Point {i + 1} title</label>
            <input id={`wt-${it.id}`} className="field" value={it.title} onChange={(ev) => setItems(items.map((x) => (x.id === it.id ? { ...x, title: ev.target.value } : x)))} />
            <label className="label" htmlFor={`wb-${it.id}`}>Description</label>
            <textarea id={`wb-${it.id}`} rows={2} className="field" value={it.body} onChange={(ev) => setItems(items.map((x) => (x.id === it.id ? { ...x, body: ev.target.value } : x)))} />
            <button type="button" className="btn btn-danger btn-sm" onClick={() => { if (confirm("Remove this point? It is deleted when you save.")) setItems(items.filter((x) => x.id !== it.id)); }}><Trash2 size={14} aria-hidden="true" /> Remove</button>
          </div>
        ))}
        {items.length < 8 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setItems([...items, { id: crypto.randomUUID(), title: "", body: "" }])}><Plus size={14} aria-hidden="true" /> Add point</button>}
        {t("approachTitle", "Learning approach heading", s.learningApproach.title)}
        {t("approachBody", "Learning approach text", s.learningApproach.body, { rows: 5, optional: true, hint: "Describe the real teaching approach. Leave empty to hide the panel." })}
      </>)}
      {section("About page", <>
        {t("aboutIntro", "Introduction", s.about.intro, { rows: 4 })}
        {t("aboutMission", "Mission / teaching philosophy", s.about.mission, { rows: 4, optional: true, hint: "Hidden when empty." })}
        {t("aboutHistory", "History (verified facts only)", s.about.history, { rows: 4, optional: true, hint: "Hidden when empty." })}
        {t("aboutFacilities", "Facilities (verified only)", s.about.facilities, { rows: 4, optional: true, hint: "Hidden when empty." })}
      </>)}
      {section("Batches and seats", <>
        {t("batches", "Upcoming batches", s.batches ?? "", { rows: 6, optional: true, hint: "One per line: 2026-01-12 | Course name | Timing | Seats left. Timing and seats are optional. Past dates hide automatically." })}
      </>)}
      {section("Footer, SEO and privacy", <>
        {t("footerText", "Footer text", s.footerText, { optional: true })}
        {t("seoTitle", "Default SEO title", s.seo.title)}
        {t("seoDescription", "Default meta description", s.seo.description, { rows: 3 })}
        {t("enquiryNotice", "Note under the enquiry consent box", s.enquiryNotice, { optional: true })}
        {t("retentionContact", "Contact for data correction / deletion requests", s.retentionContact, { hint: "Shown in the privacy policy." })}
      </>)}
      <div className="sticky bottom-0 border border-navy bg-white p-4"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button></div>
    </form>
  );
}
