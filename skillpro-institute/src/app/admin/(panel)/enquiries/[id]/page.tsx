import Link from "next/link";
import { notFound } from "next/navigation";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { anonymiseEnquiry, deleteEnquiry, updateEnquiry } from "../../../_actions/enquiries";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { formatDate, telHref } from "@/lib/format";
import { ENQUIRY_STATUSES } from "@/lib/types";

export const metadata = { title: "Enquiry" };

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  const { id } = await params;
  const e = (await getRepo().listEnquiries()).find((x) => x.id === id);
  if (!e) notFound();
  const rows: [string, React.ReactNode][] = [
    ["Received", formatDate(e.createdAt)],
    ["Phone", <a key="p" href={telHref(e.phone)} className="num">{e.phone}</a>],
    ["Email", e.email ? <a key="e" href={`mailto:${e.email}`}>{e.email}</a> : "—"],
    ["Course", e.courseTitle ?? "Not specified"],
    ["Prefers", e.contactMethod],
    ["Consent given", formatDate(e.consentAt)],
    ["Message", e.message ? <span key="m" className="whitespace-pre-line">{e.message}</span> : "—"],
  ];
  return (
    <div className="max-w-3xl">
      <p><Link href="/admin/enquiries">← All enquiries</Link></p>
      <h1 className="mt-3 !text-3xl">{e.name}</h1>
      <dl className="mt-6 border-t border-navy bg-white">
        {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[8rem_1fr] gap-3 border-b border-rule px-4 py-3"><dt className="font-semibold text-navy">{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <form action={updateEnquiry} className="mt-8 space-y-4 border border-navy bg-white p-5">
        <input type="hidden" name="id" value={e.id} />
        <div><label htmlFor="status" className="label">Status</label><select id="status" name="status" defaultValue={e.status} className="field max-w-xs">{ENQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="notes" className="label">Internal notes</label><textarea id="notes" name="notes" rows={5} className="field" defaultValue={e.notes} /></div>
        <button className="btn btn-primary" type="submit">Save changes</button>
      </form>
      <section className="mt-8 border-t border-rule pt-6" aria-labelledby="data-h">
        <h2 id="data-h" className="!text-lg">Personal data</h2>
        <p className="mt-1 text-sm text-muted">Anonymising removes the name, phone, email, message and notes but keeps the course and status for statistics.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <ConfirmButton action={anonymiseEnquiry} fields={{ id: e.id }} label="Anonymise" confirmLabel="Anonymise" title="Anonymise this enquiry?" message="The visitor’s personal details will be permanently removed." small={false} />
          {user.role === "owner" && <ConfirmButton action={deleteEnquiry} fields={{ id: e.id }} label="Delete enquiry" title="Delete this enquiry?" message="The record is permanently deleted." small={false} />}
        </div>
      </section>
    </div>
  );
}
