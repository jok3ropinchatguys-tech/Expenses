"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";

export interface FinderCourse { slug: string; title: string; summary: string; duration?: string; fee?: string }

type Q = { id: string; text: string; options: { v: string; label: string }[] };

const QUESTIONS: Q[] = [
  { id: "who", text: "Which describes you best?", options: [
    { v: "student", label: "I’m a student" },
    { v: "seeker", label: "I’m a job seeker" },
    { v: "accountant", label: "I’m an accountant or already work in accounts" },
  ] },
  { id: "goal", text: "What do you want to learn?", options: [
    { v: "books", label: "Accounting software and Goods and Services Tax" },
    { v: "tax", label: "Income Tax and Tax Deducted at Source" },
    { v: "payroll", label: "Payroll, Provident Fund and Employees’ State Insurance" },
    { v: "office", label: "Microsoft Office and Excel" },
    { v: "all", label: "A complete, job-ready package" },
  ] },
  { id: "level", text: "How much do you know already?", options: [
    { v: "new", label: "Starting from zero" },
    { v: "basic", label: "I know the basics" },
    { v: "work", label: "I use it at work and want to go deeper" },
  ] },
];

/** Editorial rules: first match wins. Slugs missing from the live course list are skipped. */
function pick(a: Record<string, string>): { slugs: string[]; why: string } {
  const { goal, level, who } = a;
  if (goal === "all") return { slugs: who === "accountant" ? ["corporate-accounting-masterclass", "tally-gst-income-tax-tds"] : ["tally-gst-income-tax", "corporate-accounting-masterclass"], why: "You want everything in one place, so a combined program usually fits best." };
  if (goal === "office") return level === "new" ? { slugs: ["microsoft-office", "executive-office-automation"], why: "Start with the Office fundamentals." } : { slugs: ["advanced-excel-fastrack", "executive-office-automation"], why: "You already know the basics, so go straight to Excel depth." };
  if (goal === "tax") return level === "work" || who === "accountant" ? { slugs: ["tds", "income-tax"], why: "Focused tax courses suit people who already work in accounts." } : { slugs: ["income-tax", "tally-gst-income-tax"], why: "Income Tax is the natural starting point, and the combined program adds Tally Prime and Goods and Services Tax." };
  if (goal === "payroll") return { slugs: ["payroll", "corporate-accounting-masterclass"], why: "Payroll is its own course, and it is also part of the complete masterclass." };
  // books
  if (level === "new") return { slugs: ["tally-prime", "tally-gst"], why: "Begin with Tally Prime; the combined program adds Goods and Services Tax." };
  return { slugs: ["gst", "tally-gst"], why: "You have the basics, so Goods and Services Tax is the useful next step." };
}

export function CourseFinder({ courses }: { courses: FinderCourse[] }) {
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<Record<string, string>>({});
  const done = step >= QUESTIONS.length;
  const q = QUESTIONS[step];

  const result = done ? pick(ans) : null;
  const matches = result ? result.slugs.map((s) => courses.find((c) => c.slug === s)).filter((c): c is FinderCourse => !!c) : [];

  return (
    <div className="rounded-2xl border border-rule bg-white p-6 shadow-[0_20px_50px_-30px_rgba(16,36,62,0.35)] sm:p-8">
      <div className="mb-6 flex gap-2" aria-hidden="true">
        {QUESTIONS.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < step || done ? "bg-accent" : i === step ? "bg-[#9cc3f5]" : "bg-[#e6f0fd]"}`} />)}
      </div>
      {!done ? (
        <div key={q.id} className="fade-step">
          <p className="num text-sm font-semibold text-muted">Question {step + 1} of {QUESTIONS.length}</p>
          <h2 className="mt-1 text-2xl">{q.text}</h2>
          <div role="group" aria-label={q.text} className="mt-5 grid gap-3">
            {q.options.map((o) => (
              <button key={o.v} type="button" onClick={() => { setAns({ ...ans, [q.id]: o.v }); setStep(step + 1); }}
                className="rounded-xl border border-rule bg-white px-4 py-3 text-left font-semibold text-navy transition hover:-translate-y-0.5 hover:border-accent hover:bg-[#e6f0fd] focus-visible:border-accent focus-visible:bg-[#e6f0fd]">
                {o.label}
              </button>
            ))}
          </div>
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="mt-4 text-sm font-semibold underline">Back</button>}
        </div>
      ) : (
        <div className="fade-step" aria-live="polite">
          <h2 className="text-2xl">{matches.length ? "We suggest" : "Let us guide you"}</h2>
          {result && <p className="mt-2 text-muted">{result.why}</p>}
          <ul className="mt-5 grid gap-4">
            {matches.map((c, i) => (
              <li key={c.slug} className={`rounded-xl border p-4 ${i === 0 ? "border-accent bg-[#e6f0fd]" : "border-rule"}`}>
                {i === 0 && <span className="num text-xs font-bold uppercase tracking-wide text-accent">Best match</span>}
                <p className="text-lg font-bold text-navy">{c.title}</p>
                <p className="mt-1 text-sm text-muted">{c.summary}</p>
                <p className="num mt-2 text-sm font-semibold">{[c.duration, c.fee].filter(Boolean).join(" · ")}</p>
                <Link href={`/courses/${c.slug}`} className="btn btn-primary mt-3 inline-flex items-center gap-2">View course <ArrowRight size={16} aria-hidden="true" /></Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-4">
            <Link href={`/demo-class${matches[0] ? `?course=${matches[0].slug}` : ""}`} className="font-semibold">Book a free demo class</Link>
            <Link href="/contact" className="font-semibold">Talk to us</Link>
            <button type="button" onClick={() => { setStep(0); setAns({}); }} className="inline-flex items-center gap-1 font-semibold underline"><RotateCcw size={14} aria-hidden="true" /> Start again</button>
          </div>
        </div>
      )}
    </div>
  );
}
