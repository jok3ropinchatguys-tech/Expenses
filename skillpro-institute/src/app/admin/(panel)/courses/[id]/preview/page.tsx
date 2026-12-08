import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { CourseView } from "@/components/site/CourseView";
import { toPreviewCourse, toPublicCourse } from "@/lib/publicize";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Course preview", robots: { index: false, follow: false } };

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const repo = getRepo();
  const [courses, cats, settings] = await Promise.all([repo.listCourses(), repo.listCategories(), repo.getSettings()]);
  const course = courses.find((c) => c.id === id);
  if (!course) notFound();
  const pub = toPreviewCourse(course);
  const related = course.relatedIds.map((rid) => courses.find((c) => c.id === rid)).map((c) => (c ? toPublicCourse(c) : null)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const isLive = course.status === "published";
  return (
    <div className="-mx-5 -my-8 bg-white sm:-mx-8">
      <div role="status" className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 bg-navy px-5 py-3 text-white">
        <p className="font-semibold">Preview — {isLive ? "this is how the live page looks" : `this ${course.status} course is NOT visible to the public`}. Price shown exactly as visitors will see it.</p>
        <Link href={`/admin/courses/${id}`} className="btn btn-light btn-sm">Back to editor</Link>
      </div>
      <SiteHeader settings={settings} />
      <CourseView course={pub} settings={settings} category={cats.find((c) => c.id === course.categoryId)} related={related} preview />
    </div>
  );
}
