import Link from "next/link";
import { notFound } from "next/navigation";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { CourseEditor } from "@/components/admin/CourseEditor";

export const metadata = { title: "Edit course" };

export default async function EditCourse({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  const repo = getRepo();
  const [courses, cats] = await Promise.all([repo.listCourses(), repo.listCategories()]);
  const course = courses.find((c) => c.id === id);
  if (!course) notFound();
  const url = (p?: string) => (p ? repo.mediaUrl(p) : undefined);
  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="!text-3xl">Edit course</h1>
        <p className="flex gap-3">
          <Link href={`/admin/courses/${id}/preview`} className="btn btn-secondary btn-sm">Preview</Link>
          {course.status === "published" && <Link href={`/courses/${course.slug}`} target="_blank" className="btn btn-secondary btn-sm">View live</Link>}
        </p>
      </div>
      {saved && <p role="status" className="mt-4 border-l-4 border-ok bg-white px-4 py-2 font-semibold text-ok">Saved. {course.status === "published" ? "The public page will update within moments." : `Status: ${course.status} — not visible to the public.`}</p>}
      <CourseEditor
        key={course.updatedAt}
        initial={course}
        categories={cats.filter((c) => !c.archived || c.id === course.categoryId)}
        others={courses.filter((c) => c.id !== id).map((c) => ({ id: c.id, title: c.title }))}
        urls={{ cover: url(course.cover?.path), infographic: url(course.infographic?.path), pdf: url(course.syllabusPdf?.path), og: url(course.seo.ogImage?.path) }}
        nextOrder={course.displayOrder}
      />
    </div>
  );
}
