"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveFaqs, type SettingsState } from "@/app/admin/_actions/settings";
import type { Faqish } from "@/lib/types";
import { SettingsMessage } from "./fields";

export function FaqEditor({ initial }: { initial: Faqish[] }) {
  const [state, action, pending] = useActionState(saveFaqs, {} as SettingsState);
  const [items, setItems] = useState(initial);
  const patch = (id: string, p: Partial<Faqish>) => setItems(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const c = [...items];
    [c[i], c[j]] = [c[j], c[i]];
    setItems(c);
  };
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="faqs" value={JSON.stringify(items)} />
      <SettingsMessage ok={state.ok} message={state.message} />
      {items.map((f, i) => (
        <fieldset key={f.id} className="space-y-3 border border-rule bg-white p-4">
          <legend className="px-1 font-display text-sm font-bold text-brand">FAQ {i + 1}</legend>
          <div><label className="label" htmlFor={`q-${f.id}`}>Question</label><input id={`q-${f.id}`} className="field" value={f.question} onChange={(e) => patch(f.id, { question: e.target.value })} /></div>
          <div><label className="label" htmlFor={`a-${f.id}`}>Answer</label><textarea id={`a-${f.id}`} rows={3} className="field" value={f.answer} onChange={(e) => patch(f.id, { answer: e.target.value })} /><p className="hint">Start with a direct answer, then add detail. Only publish answers the institute has confirmed.</p></div>
          <label className="flex items-center gap-2 font-semibold text-navy"><input type="checkbox" className="h-4 w-4 accent-[#1557b0]" checked={f.published} onChange={(e) => patch(f.id, { published: e.target.checked })} /> Published on the website</label>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" aria-label={`Move FAQ ${i + 1} up`} onClick={() => move(i, -1)}><ArrowUp size={14} aria-hidden="true" /></button>
            <button type="button" className="btn btn-secondary btn-sm" aria-label={`Move FAQ ${i + 1} down`} onClick={() => move(i, 1)}><ArrowDown size={14} aria-hidden="true" /></button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => { if (confirm("Remove this FAQ? It is deleted when you save.")) setItems(items.filter((x) => x.id !== f.id)); }}><Trash2 size={14} aria-hidden="true" /> Remove</button>
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-secondary" onClick={() => setItems([...items, { id: crypto.randomUUID(), question: "", answer: "", published: true }])}><Plus size={16} aria-hidden="true" /> Add FAQ</button>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save FAQs"}</button>
      </div>
    </form>
  );
}
