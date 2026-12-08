import Link from "next/link";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireAdmin();
  const { denied } = await searchParams;
  const repo = getRepo();
  const [courses, enquiries, audit] = await Promise.all([repo.listCourses(), repo.listEnquiries(), repo.listAudit(8)]);
  const stats = [
    { label: "Published courses", value: courses.filter((c) => c.status === "published").length },
    { label: "Draft courses", value: courses.filter((c) => c.status === "draft").length },
    { label: "Total enquiries", value: enquiries.length },
    { label: "New enquiries", value: enquiries.filter((e) => e.status === "new").length },
  ];
  const recent = [...courses].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);
  return (
    <div className="max-w-5xl">
      <h1 className="!text-3xl">Dashboard</h1>
      {denied && <p role="alert" className="mt-4 border-l-4 border-danger bg-white px-4 py-2 font-semibold text-danger">That area is available to the owner account only.</p>}
      <dl className="mt-6 grid grid-cols-2 border border-navy bg-white lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="border-b border-r border-rule p-5 last:border-r-0">
            <dt className="text-sm font-semibold text-muted">{s.label}</dt>
            <dd className="num mt-1 font-display text-4xl font-extrabold text-navy">{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 flex flex-wrap gap-3">
        <Link href="/admin/courses/new" className="btn btn-primary">Add course</Link>
        <Link href="/admin/enquiries" className="btn btn-secondary">View enquiries</Link>
        {user.role === "owner" && <Link href="/admin/site-settings" className="btn btn-secondary">Edit site details</Link>}
      </p>
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="recent-h">
          <h2 id="recent-h" className="!text-xl">Recently updated courses</h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule bg-white">
            {recent.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <Link href={`/admin/courses/${c.id}`} className="font-semibold">{c.title}</Link>
                <span className="text-sm text-muted">{c.status} · {formatDate(c.updatedAt)}</span>
              </li>
            ))}
            {recent.length === 0 && <li className="px-3 py-4 text-muted">No courses yet.</li>}
          </ul>
        </section>
        <section aria-labelledby="audit-h">
          <h2 id="audit-h" className="!text-xl">Recent admin activity</h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule bg-white text-sm">
            {audit.map((a) => (
              <li key={a.id} className="px-3 py-2.5"><span className="font-semibold text-navy">{a.summary}</span><br /><span className="text-muted">{a.actorEmail} · {formatDate(a.createdAt)}</span></li>
            ))}
            {audit.length === 0 && <li className="px-3 py-4 text-muted">No activity recorded yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
