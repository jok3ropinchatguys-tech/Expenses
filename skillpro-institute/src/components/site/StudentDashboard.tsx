"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, GraduationCap, Home, MessageCircle, Settings, BookOpen } from "lucide-react";

interface DCourse { slug: string; title: string; duration?: string; modules: string[] }
interface DBatch { date: string; course: string; timing: string; seats: number | null }
type Tab = "dashboard" | "courses" | "calendar" | "messages" | "settings";
const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "courses", label: "My courses", icon: BookOpen },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "settings", label: "Settings", icon: Settings },
];
const KEY = "skillpro-plan-v1";
type Plan = Record<string, string[]>; // slug -> completed module titles ("" entry means saved)

/** A learning planner stored only in this browser: save courses, tick topics, see progress. No account needed. */
export function StudentDashboard({ courses, batches, whatsapp }: { courses: DCourse[]; batches: DBatch[]; whatsapp?: string }) {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [plan, setPlan] = useState<Plan>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setPlan(JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* ignore */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(plan)); }, [plan, ready]);

  const saved = useMemo(() => courses.filter((c) => plan[c.slug]), [courses, plan]);
  const pct = (c: DCourse) => (c.modules.length ? Math.round(((plan[c.slug] ?? []).filter(Boolean).length / c.modules.length) * 100) : 0);
  const toggleSave = (slug: string) => setPlan((p) => { const n = { ...p }; if (n[slug]) delete n[slug]; else n[slug] = []; return n; });
  const toggleModule = (slug: string, m: string) => setPlan((p) => { const cur = p[slug] ?? []; return { ...p, [slug]: cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m] }; });
  const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto rounded-xl border border-rule bg-[#0f131b] p-2 lg:flex-col lg:overflow-visible">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg border-l-2 px-4 py-3 text-left font-display text-sm font-bold transition-colors ${tab === id ? "border-brand bg-brand/10 text-brand" : "border-transparent text-ink hover:bg-white/5 hover:text-white"}`}>
            <Icon size={18} aria-hidden="true" />{label}
          </button>
        ))}
      </nav>

      <div className="min-w-0">
        {tab === "dashboard" && (
          <div className="fade-step space-y-6">
            <div>
              <p className="folio">Dashboard</p>
              <h2>Your learning plan</h2>
              <p className="mt-2 max-w-[56ch] text-muted">Save courses, tick off topics as you learn and watch your progress. It is stored on this device only, so no sign-in is needed.</p>
            </div>
            <dl className="grid gap-4 sm:grid-cols-3">
              {[{ l: "Saved courses", v: saved.length }, { l: "Topics completed", v: saved.reduce((n, c) => n + (plan[c.slug] ?? []).filter(Boolean).length, 0) }, { l: "Upcoming batches", v: batches.length }].map((x) => (
                <div key={x.l} className="rounded-xl border border-rule bg-white p-5"><dd className="num font-display text-4xl font-bold text-brand">{x.v}</dd><dt className="mt-1 text-sm text-muted">{x.l}</dt></div>
              ))}
            </dl>
            {saved.length === 0 ? (
              <p className="rounded-xl border border-dashed border-rule p-6 text-muted">You have not saved a course yet. Open <button className="font-bold text-brand underline" onClick={() => setTab("courses")}>My courses</button> and pick the ones you are interested in.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {saved.map((c) => (
                  <li key={c.slug} className="rounded-xl border border-rule bg-white p-5">
                    <p className="font-display text-lg font-bold text-navy">{c.title}</p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[linear-gradient(90deg,#b8935a,#f1dcb0)] transition-all duration-500" style={{ width: `${pct(c)}%` }} /></div>
                    <p className="num mt-2 flex justify-between text-sm text-muted"><span>{pct(c)}% complete</span>{c.duration && <span>{c.duration}</span>}</p>
                    <button className="mt-3 text-sm font-bold text-brand" onClick={() => setTab("courses")}>Update topics →</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "courses" && (
          <div className="fade-step space-y-5">
            <h2>My courses</h2>
            <ul className="space-y-4">
              {courses.map((c) => {
                const on = Boolean(plan[c.slug]);
                return (
                  <li key={c.slug} className="rounded-xl border border-rule bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><p className="font-display text-lg font-bold text-navy">{c.title}</p>{c.duration && <p className="text-sm text-muted">{c.duration}</p>}</div>
                      <div className="flex gap-2">
                        <Link href={`/courses/${c.slug}`} className="btn btn-secondary btn-sm">Details</Link>
                        <button onClick={() => toggleSave(c.slug)} aria-pressed={on} className={`btn btn-sm ${on ? "btn-secondary" : "btn-primary"}`}>{on ? "Remove" : "Save to my plan"}</button>
                      </div>
                    </div>
                    {on && c.modules.length > 0 && (
                      <fieldset className="mt-4 border-t border-rule pt-4">
                        <legend className="sr-only">Topics in {c.title}</legend>
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {c.modules.map((m) => (
                            <li key={m}><label className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#d4b483]" checked={(plan[c.slug] ?? []).includes(m)} onChange={() => toggleModule(c.slug, m)} />{m}</label></li>
                          ))}
                        </ul>
                      </fieldset>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {tab === "calendar" && (
          <div className="fade-step space-y-5">
            <h2>Calendar</h2>
            {batches.length === 0 ? <p className="text-muted">The next batch dates will be announced soon. Book a free demo class or send an enquiry and we will tell you first.</p> : (
              <ul className="space-y-3">
                {batches.map((b, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rule bg-white p-4">
                    <div><p className="font-display font-bold text-navy">{b.course}</p><p className="text-sm text-muted">{b.timing}</p></div>
                    <div className="text-right"><p className="num font-bold text-brand">{fmt(b.date)}</p>{b.seats != null && <p className="text-sm text-muted">{b.seats} seats left</p>}</div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/demo-class" className="btn btn-primary">Book a free demo class</Link>
          </div>
        )}

        {tab === "messages" && (
          <div className="fade-step space-y-4">
            <h2>Messages</h2>
            <p className="max-w-[56ch] text-muted">Chat with the institute directly. We reply on WhatsApp, phone or email, whichever you choose.</p>
            <div className="flex flex-wrap gap-3">
              {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary gap-2"><MessageCircle size={18} aria-hidden="true" />Chat on WhatsApp</a>}
              <Link href="/contact" className="btn btn-secondary">Send an enquiry</Link>
            </div>
          </div>
        )}

        {tab === "settings" && (
          <div className="fade-step space-y-4">
            <h2>Settings</h2>
            <p className="max-w-[56ch] text-muted">Your plan is saved in this browser only. Clearing it removes your saved courses and ticked topics.</p>
            <button className="btn btn-danger" onClick={() => { if (confirm("Clear your saved plan on this device?")) setPlan({}); }}>Clear my plan</button>
            <p className="flex items-center gap-2 text-sm text-muted"><GraduationCap size={16} aria-hidden="true" />Student accounts and certificates will be added by the institute later.</p>
          </div>
        )}
      </div>
    </div>
  );
}
