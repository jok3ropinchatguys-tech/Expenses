import Link from "next/link";
import { ArrowDown, ArrowUp, Copy, Eye, Pencil } from "lucide-react";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { deleteCourse, duplicateCourse, moveCourse, setCourseStatus } from "../../_actions/courses";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { formatDate, formatMoney } from "@/lib/format";
import { COURSE_STATUSES } from "@/lib/types";

export const metadata = { title: "Courses" };

export default async function CoursesAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  await requireAdmin();
  const { q = "", status = "", category = "" } = await searchParams;
  const repo = getRepo();
  const [courses, cats] = await Promise.all([repo.listCourses(), repo.listCategories()]);
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const rows = courses
    .filter((c) => (!q || c.title.toLowerCase().includes(q.toLowerCase())) && (!status || c.status === status) && (!category || c.categoryId === category))
    .sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
  const filtered = Boolean(q || status || category);

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="!text-3xl">Courses</h1>
        <Link href="/admin/courses/new" className="btn btn-primary">Add course</Link>
      </div>
      <form method="get" className="mt-6 grid gap-3 border border-rule bg-white p-4 sm:grid-cols-[1fr_10rem_14rem_auto]" role="search" aria-label="Filter courses">
        <div><label htmlFor="q" className="label">Search title</label><input id="q" name="q" defaultValue={q} className="field" /></div>
        <div><label htmlFor="status" className="label">Status</label><select id="status" name="status" defaultValue={status} className="field"><option value="">All</option>{COURSE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        <div><label htmlFor="category" className="label">Category</label><select id="category" name="category" defaultValue={category} className="field"><option value="">All</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="flex items-end gap-2"><button className="btn btn-secondary" type="submit">Filter</button>{filtered && <Link href="/admin/courses" className="btn btn-sm">Clear</Link>}</div>
      </form>

      <div className="mt-6 overflow-x-auto border border-navy bg-white">
        <table className="w-full min-w-[56rem] text-left text-[0.95rem]">
          <caption className="sr-only">Courses</caption>
          <thead className="bg-navy text-white"><tr>{["Course", "Category", "Fee", "Status", "Updated", "Actions"].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-display text-sm">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-rule">
            {rows.map((c) => (
              <tr key={c.id}>
                <th scope="row" className="px-3 py-3 font-semibold"><Link href={`/admin/courses/${c.id}`}>{c.title}</Link>{c.featured && <span className="ml-2 border border-brand px-1.5 text-xs font-bold text-brand">Featured</span>}</th>
                <td className="px-3 py-3">{c.categoryId ? catName.get(c.categoryId) ?? "—" : "—"}</td>
                <td className="num px-3 py-3">{c.priceMode === "exact" || c.priceMode === "starting" ? (c.price ? formatMoney(c.price, c.currency) : "—") : c.priceMode === "enquire" ? "Enquire" : "Hidden"}</td>
                <td className="px-3 py-3"><span className="font-semibold">{c.status}</span></td>
                <td className="px-3 py-3 text-sm text-muted">{formatDate(c.updatedAt)}</td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/admin/courses/${c.id}`} className="btn btn-secondary btn-sm" aria-label={`Edit ${c.title}`}><Pencil size={14} aria-hidden="true" /> Edit</Link>
                    <Link href={`/admin/courses/${c.id}/preview`} className="btn btn-secondary btn-sm" aria-label={`Preview ${c.title}`}><Eye size={14} aria-hidden="true" /></Link>
                    <form action={setCourseStatus}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="status" value={c.status === "published" ? "draft" : "published"} />
                      <button className="btn btn-secondary btn-sm" type="submit">{c.status === "published" ? "Unpublish" : "Publish"}</button>
                    </form>
                    {c.status !== "archived" && (
                      <form action={setCourseStatus}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value="archived" /><button className="btn btn-secondary btn-sm" type="submit">Archive</button></form>
                    )}
                    <form action={duplicateCourse}><input type="hidden" name="id" value={c.id} /><button className="btn btn-secondary btn-sm" type="submit" aria-label={`Duplicate ${c.title}`}><Copy size={14} aria-hidden="true" /></button></form>
                    {!filtered && (
                      <>
                        <form action={moveCourse}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="up" /><button className="btn btn-secondary btn-sm" aria-label={`Move ${c.title} up`}><ArrowUp size={14} aria-hidden="true" /></button></form>
                        <form action={moveCourse}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="down" /><button className="btn btn-secondary btn-sm" aria-label={`Move ${c.title} down`}><ArrowDown size={14} aria-hidden="true" /></button></form>
                      </>
                    )}
                    <ConfirmButton action={deleteCourse} fields={{ id: c.id }} label="Delete" title={`Delete “${c.title}”?`} message="This permanently removes the course, its syllabus and uploaded files. To keep it but hide it from the website, archive it instead." />
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">No courses match.</td></tr>}
          </tbody>
        </table>
      </div>
      {filtered && <p className="mt-3 text-sm text-muted">Reordering is available when no filter is applied.</p>}
    </div>
  );
}
