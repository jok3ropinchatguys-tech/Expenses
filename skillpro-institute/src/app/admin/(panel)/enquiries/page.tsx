import Link from "next/link";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { ENQUIRY_STATUSES } from "@/lib/types";

export const metadata = { title: "Enquiries" };

export default async function EnquiriesAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; course?: string; from?: string; to?: string }> }) {
  const user = await requireAdmin();
  const { q = "", status = "", course = "", from = "", to = "" } = await searchParams;
  const all = await getRepo().listEnquiries();
  const courses = [...new Set(all.map((e) => e.courseTitle).filter(Boolean))] as string[];
  const rows = all.filter((e) => {
    const day = e.createdAt.slice(0, 10);
    return (!q || `${e.name} ${e.phone} ${e.email ?? ""}`.toLowerCase().includes(q.toLowerCase())) && (!status || e.status === status) && (!course || e.courseTitle === course) && (!from || day >= from) && (!to || day <= to);
  });
  const exportQs = new URLSearchParams(Object.entries({ q, status, course, from, to }).filter(([, v]) => v)).toString();
  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="!text-3xl">Enquiries</h1>
        {user.role === "owner" && <a href={`/admin/enquiries/export${exportQs ? `?${exportQs}` : ""}`} className="btn btn-secondary">Export CSV</a>}
      </div>
      <p className="mt-2 max-w-[70ch] text-sm text-muted">Enquiries contain personal data. Use them only to reply to the visitor, do not share them, and delete or anonymise them once no longer needed. CSV exports are owner-only and recorded in the audit log.</p>
      <form method="get" role="search" aria-label="Filter enquiries" className="mt-6 grid gap-3 border border-rule bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_12rem_9rem_9rem_auto]">
        <div><label htmlFor="q" className="label">Search</label><input id="q" name="q" defaultValue={q} className="field" placeholder="Name, phone, email" /></div>
        <div><label htmlFor="status" className="label">Status</label><select id="status" name="status" defaultValue={status} className="field"><option value="">All</option>{ENQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="course" className="label">Course</label><select id="course" name="course" defaultValue={course} className="field"><option value="">All</option>{courses.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="from" className="label">From</label><input id="from" name="from" type="date" defaultValue={from} className="field" /></div>
        <div><label htmlFor="to" className="label">To</label><input id="to" name="to" type="date" defaultValue={to} className="field" /></div>
        <div className="flex items-end"><button className="btn btn-secondary" type="submit">Filter</button></div>
      </form>
      <div className="mt-6 overflow-x-auto border border-navy bg-white">
        <table className="w-full min-w-[44rem] text-left text-[0.95rem]">
          <caption className="sr-only">Enquiries</caption>
          <thead className="bg-navy text-white"><tr>{["Received", "Name", "Phone", "Course", "Status"].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-display text-sm">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-rule">
            {rows.map((e) => (
              <tr key={e.id}>
                <td className="px-3 py-3 text-sm">{formatDate(e.createdAt)}</td>
                <th scope="row" className="px-3 py-3 font-semibold"><Link href={`/admin/enquiries/${e.id}`}>{e.name}</Link></th>
                <td className="num px-3 py-3">{e.phone}</td>
                <td className="px-3 py-3">{e.courseTitle ?? "—"}</td>
                <td className="px-3 py-3 font-semibold">{e.status}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted">{all.length ? "No enquiries match." : "No enquiries yet. They appear here when visitors use the contact form."}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
