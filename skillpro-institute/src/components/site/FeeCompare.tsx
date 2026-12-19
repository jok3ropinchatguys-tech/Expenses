import Link from "next/link";
import { formatMoney } from "@/lib/format";
import type { PublicCourse } from "@/lib/types";

const amount = (c: PublicCourse) => (c.fee.kind === "exact" || c.fee.kind === "starting" ? c.fee.amount : null);

/** Combined program vs buying its courses one by one. Shows numbers only from the entered fees. */
export function FeeCompare({ combo, all }: { combo: PublicCourse; all: PublicCourse[] }) {
  const parts = combo.relatedIds.map((id) => all.find((c) => c.id === id)).filter((c): c is PublicCourse => !!c);
  const prices = parts.map(amount);
  const own = amount(combo);
  if (parts.length < 2 || own === null || prices.some((p) => p === null)) return null;
  const sum = (prices as number[]).reduce((a, b) => a + b, 0);
  const saving = sum - own;
  const cur = combo.fee.kind === "exact" || combo.fee.kind === "starting" ? combo.fee.currency : "INR";
  const pct = sum > 0 ? Math.round((saving / sum) * 100) : 0;

  return (
    <section className="rounded-2xl border border-rule bg-white p-6 shadow-[0_20px_50px_-30px_rgba(11,47,107,0.35)]" aria-label={`Fee comparison for ${combo.title}`}>
      <h3 className="text-xl"><Link href={`/courses/${combo.slug}`} className="!no-underline">{combo.title}</Link></h3>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="num text-sm font-semibold text-muted">Buying separately</p>
          <ul className="mt-2 divide-y divide-rule text-sm">
            {parts.map((p, i) => <li key={p.id} className="flex justify-between gap-4 py-2"><span>{p.title}</span><span className="num font-semibold">{formatMoney(prices[i] as number, cur)}</span></li>)}
            <li className="flex justify-between gap-4 py-2 font-bold text-navy"><span>Total</span><span className="num">{formatMoney(sum, cur)}</span></li>
          </ul>
        </div>
        <div className="rounded-xl bg-highlight p-5">
          <p className="num text-sm font-semibold text-muted">Combined program</p>
          <p className="num mt-1 text-3xl font-extrabold text-navy">{formatMoney(own, cur)}</p>
          {saving > 0 ? (
            <>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white" aria-hidden="true"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, Math.round((own / sum) * 100))}%` }} /></div>
              <p className="mt-3 font-bold text-accent">You save {formatMoney(saving, cur)} ({pct}%)</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-muted">The combined fee is not lower than buying separately at current fees.</p>
          )}
        </div>
      </div>
    </section>
  );
}
