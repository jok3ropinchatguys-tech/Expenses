import Link from "next/link";
import { CalendarDays, Clock, Users } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { Batch } from "@/lib/batches";

export function BatchList({ batches, limit }: { batches: Batch[]; limit?: number }) {
  const list = limit ? batches.slice(0, limit) : batches;
  if (!list.length) return <p className="text-muted">The next batch dates will be announced soon. Book a free demo class or send an enquiry and we will tell you first.</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {list.map((b, i) => {
        const low = b.seats !== null && b.seats <= 5;
        return (
          <li key={i} className="rounded-xl border border-rule bg-white p-5 transition hover:-translate-y-0.5 hover:border-accent">
            <p className="flex items-center gap-2 text-sm font-bold text-accent"><CalendarDays size={16} aria-hidden="true" />Starts {formatDate(b.date)}</p>
            <p className="mt-1 text-lg font-bold text-navy">{b.course}</p>
            {b.timing && <p className="mt-1 flex items-center gap-2 text-sm text-muted"><Clock size={14} aria-hidden="true" />{b.timing}</p>}
            {b.seats !== null && (
              <p className={`num mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold ${b.seats === 0 ? "bg-[#eef1f5] text-muted" : low ? "bg-navy text-white" : "bg-[#e6f0fd] text-navy"}`}>
                <Users size={14} aria-hidden="true" />{b.seats === 0 ? "Batch full" : `${b.seats} seat${b.seats === 1 ? "" : "s"} left`}
              </p>
            )}
            <div className="mt-3"><Link href={`/demo-class?batch=${encodeURIComponent(`${b.course} (${b.date})`)}`} className="font-semibold">Book a free demo</Link></div>
          </li>
        );
      })}
    </ul>
  );
}
