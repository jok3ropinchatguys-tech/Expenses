"use client";
/* eslint-disable @next/next/no-img-element -- admin previews of just-uploaded files */

import { startTransition, useActionState, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveCourse, type CourseFormState } from "@/app/admin/_actions/courses";
import type { Category, Course, Faq, SyllabusModule } from "@/lib/types";
import { COURSE_STATUSES, PRICE_MODES } from "@/lib/types";
import { DELIVERY_OPTIONS, LEVEL_OPTIONS } from "@/lib/schemas";
import { publicFee } from "@/lib/publicize";
import { slugify } from "@/lib/format";
import { Fee } from "@/components/ui";
import { Field, describe } from "./fields";

const TABS = [
  { id: "basic", label: "Basic details" },
  { id: "info", label: "Course information" },
  { id: "pricing", label: "Pricing" },
  { id: "syllabus", label: "Syllabus" },
  { id: "media", label: "Media" },
  { id: "seo", label: "SEO" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const TAB_OF: Record<string, TabId> = {
  title: "basic", slug: "basic", summary: "basic", description: "basic", categoryId: "basic", status: "basic", displayOrder: "basic", trainerName: "basic", trainerBio: "basic",
  level: "info", duration: "info", deliveryMode: "info", languages: "info", eligibility: "info", audience: "info", outcomes: "info", tools: "info", certificateInfo: "info", faqs: "info",
  priceMode: "pricing", price: "pricing", originalPrice: "pricing", currency: "pricing", paymentInfo: "pricing", offerStart: "pricing", offerEnd: "pricing", priceNote: "pricing", priceReviewedAt: "pricing",
  modules: "syllabus",
  cover: "media", coverAlt: "media", infographic: "media", infographicAlt: "media", syllabusPdf: "media", coverCaption: "media", infographicCaption: "media",
  seoTitle: "seo", seoDescription: "seo", canonicalUrl: "seo", ogImage: "seo", focusTopic: "seo",
};
const tabFor = (key: string): TabId => TAB_OF[key.split(".")[0]] ?? "basic";

interface ModuleDraft { id: string; title: string; description: string; duration: string; topicsText: string }

const uid = () => crypto.randomUUID();

export function CourseEditor({
  initial,
  categories,
  others,
  urls,
  nextOrder,
}: {
  initial: Course | null;
  categories: Category[];
  others: { id: string; title: string }[];
  urls: { cover?: string; infographic?: string; pdf?: string; og?: string };
  nextOrder: number;
}) {
  const [state, formAction, pending] = useActionState(saveCourse, {} as CourseFormState);
  const errors = state.errors ?? {};
  const [tab, setTab] = useState<TabId>("basic");

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [seoTitle, setSeoTitle] = useState(initial?.seo.title ?? "");
  const [seoDesc, setSeoDesc] = useState(initial?.seo.description ?? "");

  const [priceMode, setPriceMode] = useState(initial?.priceMode ?? "enquire");
  const [price, setPrice] = useState(initial?.price?.toString() ?? "");
  const [orig, setOrig] = useState(initial?.originalPrice?.toString() ?? "");
  const [offerStart, setOfferStart] = useState(initial?.offerStart ?? "");
  const [offerEnd, setOfferEnd] = useState(initial?.offerEnd ?? "");
  const [priceNote, setPriceNote] = useState(initial?.priceNote ?? "");
  const [payInfo, setPayInfo] = useState(initial?.paymentInfo ?? "");

  const [modules, setModules] = useState<ModuleDraft[]>(
    (initial?.modules ?? []).map((m: SyllabusModule) => ({ id: m.id, title: m.title, description: m.description ?? "", duration: m.duration ?? "", topicsText: m.topics.join("\n") })),
  );
  const [faqs, setFaqs] = useState<Faq[]>(initial?.faqs ?? []);

  const modulesJson = JSON.stringify(
    modules.map((m) => ({ id: m.id, title: m.title, description: m.description, duration: m.duration, topics: m.topicsText.split("\n").map((t) => t.trim()).filter(Boolean) })),
  );

  const feePreview = useMemo(
    () => publicFee({ priceMode, price: price === "" ? null : Number(price), originalPrice: orig === "" ? null : Number(orig), currency: "INR", offerStart: offerStart || null, offerEnd: offerEnd || null, priceNote, paymentInfo: payInfo } as Course),
    [priceMode, price, orig, offerStart, offerEnd, priceNote, payInfo],
  );

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // handled manually so entered values and chosen files survive validation errors
    const fd = new FormData(e.currentTarget);
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    fd.set("intent", submitter?.value ?? "save");
    startTransition(() => formAction(fd));
  }

  const move = <T,>(list: T[], i: number, d: -1 | 1): T[] => {
    const j = i + d;
    if (j < 0 || j >= list.length) return list;
    const c = [...list];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  };

  const errorKeys = Object.keys(errors);
  const tabHasError = (t: TabId) => errorKeys.some((k) => tabFor(k) === t);
  const panel = (id: TabId) => ({ role: "tabpanel", id: `panel-${id}`, "aria-labelledby": `tab-${id}`, hidden: tab !== id, className: "space-y-5 pt-6", tabIndex: 0 }) as const;
  const e = (k: string) => errors[k];

  return (
    <form onSubmit={onSubmit} className="mt-6" noValidate encType="multipart/form-data" aria-label="Course editor">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="modules" value={modulesJson} />
      <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />

      {(state.message || errorKeys.length > 0) && (
        <div role="alert" className="mb-5 border-l-4 border-danger bg-[#fdf1f0] px-4 py-3 text-danger">
          <p className="font-semibold">{state.message ?? "Please fix the highlighted fields."}</p>
          {errorKeys.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {errorKeys.map((k) => (
                <li key={k}><button type="button" className="underline" onClick={() => setTab(tabFor(k))}>{TABS.find((t) => t.id === tabFor(k))?.label}</button>: {errors[k]}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {pending && <p role="status" className="mb-5 border-l-4 border-navy bg-white px-4 py-2 font-semibold">Saving… uploaded files are sent with the form, so large images may take a moment.</p>}

      <div role="tablist" aria-label="Course sections" className="flex flex-wrap gap-1 border-b border-navy">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 font-display text-sm font-bold ${tab === t.id ? "bg-navy text-white" : "bg-white text-navy hover:bg-surface"} ${tabHasError(t.id) ? "outline outline-2 -outline-offset-2 outline-[#b42318]" : ""}`}>
            {t.label}{tabHasError(t.id) && <span className="sr-only"> (has errors)</span>}
          </button>
        ))}
      </div>

      <div className="border border-t-0 border-rule bg-white p-5 sm:p-7">
        {/* BASIC */}
        <div {...panel("basic")}>
          <Field id="title" label="Course title" error={e("title")}>
            <input id="title" name="title" className="field" value={title} {...describe("title", e("title"))}
              onChange={(ev) => { setTitle(ev.target.value); if (!slugTouched) setSlug(slugify(ev.target.value)); }} />
          </Field>
          <Field id="slug" label="URL slug" error={e("slug")} hint={`Public address: /courses/${slug || "…"}. Changing the slug of a live course keeps the old address working through a redirect.`}>
            <input id="slug" name="slug" className="field num" value={slug} {...describe("slug", e("slug"), "h")}
              onChange={(ev) => { setSlug(ev.target.value); setSlugTouched(true); }} />
          </Field>
          <Field id="summary" label="Short summary" error={e("summary")} hint="One or two factual sentences. Shown on listings and in search results.">
            <textarea id="summary" name="summary" rows={2} className="field" defaultValue={initial?.summary} {...describe("summary", e("summary"), "h")} />
          </Field>
          <Field id="description" label="Full description" optional error={e("description")} hint="Supports **bold**, *italic*, bullet lists (- item), numbered lists and links. Raw HTML is not allowed.">
            <textarea id="description" name="description" rows={8} className="field" defaultValue={initial?.description} {...describe("description", e("description"), "h")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="categoryId" label="Category">
              <select id="categoryId" name="categoryId" className="field" defaultValue={initial?.categoryId ?? ""}>
                <option value="">Uncategorised</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field id="status" label="Status" hint="Only “published” courses appear on the website. “Unavailable” shows the page with a closed-for-enrolment notice.">
              <select id="status" name="status" className="field" defaultValue={initial?.status ?? "draft"} aria-describedby="status-hint">
                {COURSE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field id="displayOrder" label="Display order" hint="Lower numbers appear first.">
              <input id="displayOrder" name="displayOrder" type="number" min={0} className="field num" defaultValue={initial?.displayOrder ?? nextOrder} />
            </Field>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-3 font-semibold text-navy"><input type="checkbox" name="featured" defaultChecked={initial?.featured} className="h-5 w-5 accent-[#1557b0]" /> Featured on the homepage</label>
            </div>
          </div>
          <Field id="trainerName" label="Trainer name" optional hint="Only add a trainer with their consent and real details.">
            <input id="trainerName" name="trainerName" className="field" defaultValue={initial?.trainerName} />
          </Field>
          <Field id="trainerBio" label="Trainer profile" optional>
            <textarea id="trainerBio" name="trainerBio" rows={3} className="field" defaultValue={initial?.trainerBio} />
          </Field>
        </div>

        {/* INFO */}
        <div {...panel("info")}>
          <p className="hint">Leave a field empty to hide it on the public page. Nothing is shown as a placeholder.</p>
          <datalist id="levels">{LEVEL_OPTIONS.map((l) => <option key={l} value={l} />)}</datalist>
          <datalist id="modes">{DELIVERY_OPTIONS.map((l) => <option key={l} value={l} />)}</datalist>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="duration" label="Duration" optional hint="Free text, e.g. “20 hours” or “3 months”."><input id="duration" name="duration" className="field" defaultValue={initial?.duration} /></Field>
            <Field id="deliveryMode" label="Delivery mode" optional><input id="deliveryMode" name="deliveryMode" list="modes" className="field" defaultValue={initial?.deliveryMode} /></Field>
            <Field id="level" label="Level" optional><input id="level" name="level" list="levels" className="field" defaultValue={initial?.level} /></Field>
            <Field id="languages" label="Language(s) of instruction" optional><input id="languages" name="languages" className="field" defaultValue={initial?.languages} /></Field>
          </div>
          <Field id="eligibility" label="Eligibility / prerequisites" optional><textarea id="eligibility" name="eligibility" rows={2} className="field" defaultValue={initial?.eligibility} /></Field>
          <Field id="certificateInfo" label="Certificate / credential" optional hint="Only what the institute has confirmed."><input id="certificateInfo" name="certificateInfo" className="field" defaultValue={initial?.certificateInfo} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="audience" label="Who should take this course" optional hint="One item per line."><textarea id="audience" name="audience" rows={4} className="field" defaultValue={initial?.audience.join("\n")} /></Field>
            <Field id="outcomes" label="Learning outcomes" optional hint="One item per line."><textarea id="outcomes" name="outcomes" rows={4} className="field" defaultValue={initial?.outcomes.join("\n")} /></Field>
          </div>
          <Field id="tools" label="Tools / software covered" optional hint="One per line."><textarea id="tools" name="tools" rows={3} className="field" defaultValue={initial?.tools.join("\n")} /></Field>

          <fieldset>
            <legend className="label">Related courses</legend>
            <div className="grid max-h-56 gap-1 overflow-y-auto border border-rule p-3 sm:grid-cols-2">
              {others.map((o) => (
                <label key={o.id} className="flex items-center gap-2 text-[0.95rem]"><input type="checkbox" name="relatedIds" value={o.id} defaultChecked={initial?.relatedIds.includes(o.id)} className="h-4 w-4 accent-[#1557b0]" /> {o.title}</label>
              ))}
              {others.length === 0 && <p className="text-muted">No other courses yet.</p>}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="label">Course FAQs</legend>
            <p className="hint">Add only questions the institute has answered accurately.</p>
            {faqs.map((f, i) => (
              <div key={f.id} className="space-y-2 border border-rule p-3">
                <label className="label" htmlFor={`fq-${f.id}`}>Question {i + 1}</label>
                <input id={`fq-${f.id}`} className="field" value={f.question} onChange={(ev) => setFaqs(faqs.map((x) => (x.id === f.id ? { ...x, question: ev.target.value } : x)))} aria-invalid={e(`faqs.${i}.question`) ? true : undefined} />
                {e(`faqs.${i}.question`) && <p className="err">{e(`faqs.${i}.question`)}</p>}
                <label className="label" htmlFor={`fa-${f.id}`}>Answer</label>
                <textarea id={`fa-${f.id}`} rows={3} className="field" value={f.answer} onChange={(ev) => setFaqs(faqs.map((x) => (x.id === f.id ? { ...x, answer: ev.target.value } : x)))} aria-invalid={e(`faqs.${i}.answer`) ? true : undefined} />
                {e(`faqs.${i}.answer`) && <p className="err">{e(`faqs.${i}.answer`)}</p>}
                <div className="flex gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" aria-label={`Move FAQ ${i + 1} up`} onClick={() => setFaqs(move(faqs, i, -1))}><ArrowUp size={14} aria-hidden="true" /></button>
                  <button type="button" className="btn btn-secondary btn-sm" aria-label={`Move FAQ ${i + 1} down`} onClick={() => setFaqs(move(faqs, i, 1))}><ArrowDown size={14} aria-hidden="true" /></button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => { if (confirm("Remove this FAQ? It is deleted when you save the course.")) setFaqs(faqs.filter((x) => x.id !== f.id)); }}><Trash2 size={14} aria-hidden="true" /> Remove</button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFaqs([...faqs, { id: uid(), question: "", answer: "" }])}><Plus size={14} aria-hidden="true" /> Add FAQ</button>
          </fieldset>
        </div>

        {/* PRICING */}
        <div {...panel("pricing")}>
          <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
            <div className="space-y-5">
              <Field id="priceMode" label="Fee display" hint="“Enquire for fee” and “Hide” never publish the amount anywhere on the site.">
                <select id="priceMode" name="priceMode" className="field" value={priceMode} onChange={(ev) => setPriceMode(ev.target.value as typeof priceMode)}>
                  {PRICE_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </Field>
              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="price" label="Current fee" optional error={e("price")}>
                  <input id="price" name="price" inputMode="decimal" className="field num" value={price} onChange={(ev) => setPrice(ev.target.value)} {...describe("price", e("price"))} />
                </Field>
                <Field id="currency" label="Currency"><input id="currency" name="currency" className="field" defaultValue={initial?.currency ?? "INR"} maxLength={3} /></Field>
                <Field id="originalPrice" label="Original price" optional error={e("originalPrice")} hint="Only a genuine, approved reference price.">
                  <input id="originalPrice" name="originalPrice" inputMode="decimal" className="field num" value={orig} onChange={(ev) => setOrig(ev.target.value)} {...describe("originalPrice", e("originalPrice"), "h")} />
                </Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="offerStart" label="Offer starts" optional error={e("offerStart")}><input id="offerStart" name="offerStart" type="date" className="field" value={offerStart} onChange={(ev) => setOfferStart(ev.target.value)} /></Field>
                <Field id="offerEnd" label="Offer ends" optional error={e("offerEnd")}><input id="offerEnd" name="offerEnd" type="date" className="field" value={offerEnd} onChange={(ev) => setOfferEnd(ev.target.value)} {...describe("offerEnd", e("offerEnd"))} /></Field>
              </div>
              <Field id="paymentInfo" label="Payment / instalment information" optional><textarea id="paymentInfo" name="paymentInfo" rows={2} className="field" value={payInfo} onChange={(ev) => setPayInfo(ev.target.value)} /></Field>
              <Field id="priceNote" label="Fee or tax note" optional hint="Do not assume Goods and Services Tax treatment, tax inclusion or instalments: state them only if true."><textarea id="priceNote" name="priceNote" rows={2} className="field" value={priceNote} onChange={(ev) => setPriceNote(ev.target.value)} /></Field>
              <Field id="priceReviewedAt" label="Last price review (internal)" optional hint="Not shown publicly. Updated automatically when the fee changes."><input id="priceReviewedAt" name="priceReviewedAt" type="date" className="field" defaultValue={initial?.priceReviewedAt ?? ""} /></Field>
            </div>
            <aside aria-label="Public fee preview" className="self-start border border-navy p-4">
              <p className="folio !mb-2">Visitors will see</p>
              <Fee fee={feePreview} size="lg" />
              {feePreview.kind === "none" && <p className="text-muted">No fee information is shown.</p>}
            </aside>
          </div>
        </div>

        {/* SYLLABUS */}
        <div {...panel("syllabus")}>
          <p className="hint">Modules and topics are published as plain text, even when an infographic is also uploaded.</p>
          {modules.map((m, i) => (
            <fieldset key={m.id} className="space-y-3 border border-rule p-4">
              <legend className="px-1 font-display text-sm font-bold text-brand">Module {i + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
                <Field id={`mt-${m.id}`} label="Title" error={e(`modules.${i}.title`)}><input id={`mt-${m.id}`} className="field" value={m.title} onChange={(ev) => setModules(modules.map((x) => (x.id === m.id ? { ...x, title: ev.target.value } : x)))} aria-invalid={e(`modules.${i}.title`) ? true : undefined} /></Field>
                <Field id={`md-${m.id}`} label="Duration" optional><input id={`md-${m.id}`} className="field" value={m.duration} onChange={(ev) => setModules(modules.map((x) => (x.id === m.id ? { ...x, duration: ev.target.value } : x)))} /></Field>
              </div>
              <Field id={`mc-${m.id}`} label="Description" optional><textarea id={`mc-${m.id}`} rows={2} className="field" value={m.description} onChange={(ev) => setModules(modules.map((x) => (x.id === m.id ? { ...x, description: ev.target.value } : x)))} /></Field>
              <Field id={`mp-${m.id}`} label="Topics" optional hint="One topic per line."><textarea id={`mp-${m.id}`} rows={4} className="field" value={m.topicsText} onChange={(ev) => setModules(modules.map((x) => (x.id === m.id ? { ...x, topicsText: ev.target.value } : x)))} /></Field>
              <div className="flex gap-2">
                <button type="button" className="btn btn-secondary btn-sm" aria-label={`Move module ${i + 1} up`} onClick={() => setModules(move(modules, i, -1))}><ArrowUp size={14} aria-hidden="true" /></button>
                <button type="button" className="btn btn-secondary btn-sm" aria-label={`Move module ${i + 1} down`} onClick={() => setModules(move(modules, i, 1))}><ArrowDown size={14} aria-hidden="true" /></button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => { if (confirm(`Remove module “${m.title || i + 1}” and its topics? This is saved when you save the course.`)) setModules(modules.filter((x) => x.id !== m.id)); }}><Trash2 size={14} aria-hidden="true" /> Remove</button>
              </div>
            </fieldset>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModules([...modules, { id: uid(), title: "", description: "", duration: "", topicsText: "" }])}><Plus size={14} aria-hidden="true" /> Add module</button>
        </div>

        {/* MEDIA */}
        <div {...panel("media")}>
          <p className="hint">Accepted: WebP, JPEG, PNG images (max 8 MB) and PDF (max 10 MB). Files are renamed automatically.</p>
          <MediaBlock name="cover" label="Cover image" url={urls.cover} error={e("cover")} removeName="removeCover">
            <Field id="coverAlt" label="Alt text" error={e("coverAlt")} hint="Describe the image for screen-reader users."><input id="coverAlt" name="coverAlt" className="field" defaultValue={initial?.cover?.alt} {...describe("coverAlt", e("coverAlt"), "h")} /></Field>
            <Field id="coverCaption" label="Caption" optional><input id="coverCaption" name="coverCaption" className="field" defaultValue={initial?.cover?.caption} /></Field>
          </MediaBlock>
          <MediaBlock name="infographic" label="Course structure infographic" url={urls.infographic} error={e("infographic")} removeName="removeInfographic">
            <Field id="infographicAlt" label="Alt text" error={e("infographicAlt")} hint="Summarise what the infographic shows. The syllabus text above remains the main accessible version."><textarea id="infographicAlt" name="infographicAlt" rows={2} className="field" defaultValue={initial?.infographic?.alt} {...describe("infographicAlt", e("infographicAlt"), "h")} /></Field>
            <Field id="infographicCaption" label="Caption" optional><input id="infographicCaption" name="infographicCaption" className="field" defaultValue={initial?.infographic?.caption} /></Field>
          </MediaBlock>
          <MediaBlock name="syllabusPdf" label="Syllabus PDF" accept="application/pdf" url={urls.pdf} error={e("syllabusPdf")} removeName="removePdf" isPdf />
        </div>

        {/* SEO */}
        <div {...panel("seo")}>
          <Field id="seoTitle" label="SEO title" optional error={e("seoTitle")} hint={`${seoTitle.length}/70. Leave empty to use “${title || "Course"} course”.`}>
            <input id="seoTitle" name="seoTitle" className="field" value={seoTitle} maxLength={70} onChange={(ev) => setSeoTitle(ev.target.value)} />
          </Field>
          <Field id="seoDescription" label="Meta description" optional error={e("seoDescription")} hint={`${seoDesc.length}/170. Leave empty to use the short summary.`}>
            <textarea id="seoDescription" name="seoDescription" rows={3} className="field" value={seoDesc} maxLength={170} onChange={(ev) => setSeoDesc(ev.target.value)} />
          </Field>
          <Field id="canonicalUrl" label="Canonical URL override" optional error={e("canonicalUrl")} hint="Leave empty unless the same content lives at another address. Must start with https://."><input id="canonicalUrl" name="canonicalUrl" className="field" defaultValue={initial?.seo.canonicalUrl} {...describe("canonicalUrl", e("canonicalUrl"), "h")} /></Field>
          <MediaBlock name="ogImage" label="Social sharing image" url={urls.og} error={e("ogImage")} removeName="removeOgImage" />
          <Field id="focusTopic" label="Focus topic (internal)" optional hint="Editorial guidance only. Never shown publicly. Write for readers, not keyword counts."><input id="focusTopic" name="focusTopic" className="field" defaultValue={initial?.seo.focusTopic} /></Field>
          <label className="flex items-center gap-3 font-semibold text-navy"><input type="checkbox" name="noindex" defaultChecked={initial?.seo.noindex} className="h-5 w-5 accent-[#1557b0]" /> Ask search engines not to index this page (noindex)</label>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center gap-3 border border-navy bg-white p-4">
        <button type="submit" name="intent" value="save" className="btn btn-primary" disabled={pending}>Save</button>
        <button type="submit" name="intent" value="publish" className="btn btn-secondary" disabled={pending}>Save &amp; publish</button>
        {initial && (initial.status === "published" || initial.status === "unavailable") && (
          <button type="submit" name="intent" value="unpublish" className="btn btn-secondary" disabled={pending}>Unpublish (move to draft)</button>
        )}
        <span className="text-sm text-muted">Status now: <strong className="text-navy">{initial?.status ?? "new (draft)"}</strong></span>
      </div>
    </form>
  );
}

function MediaBlock({ name, label, url, error, removeName, accept = "image/webp,image/jpeg,image/png", isPdf, children }: { name: string; label: string; url?: string; error?: string; removeName: string; accept?: string; isPdf?: boolean; children?: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border border-rule p-4">
      <legend className="px-1 font-display text-sm font-bold text-navy">{label}</legend>
      {url && (
        <div className="flex flex-wrap items-start gap-4">
          {isPdf ? <a href={url} target="_blank" rel="noopener noreferrer">Current PDF</a> : <img src={url} alt="Current upload" className="max-h-40 w-auto border border-rule" />}
          <label className="flex items-center gap-2 text-sm font-semibold text-danger"><input type="checkbox" name={removeName} className="h-4 w-4" /> Remove current file on save</label>
        </div>
      )}
      <div>
        <label htmlFor={name} className="label">{url ? "Replace file" : "Upload file"}</label>
        <input id={name} name={name} type="file" accept={accept} className="field !p-2" aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-err` : undefined} />
        {error && <p id={`${name}-err`} className="err">{error}</p>}
      </div>
      {children}
    </fieldset>
  );
}
