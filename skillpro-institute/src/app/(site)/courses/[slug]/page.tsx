import { notFound, permanentRedirect } from "next/navigation";
import { CourseView } from "@/components/site/CourseView";
import { getPublicCategories, getPublicCourses, getSettings, lookupCourseSlug } from "@/lib/data";
import { courseMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getPublicCourses()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hit = await lookupCourseSlug(slug);
  if (hit.kind !== "found") return { title: "Course not found", robots: { index: false } };
  return courseMetadata(hit.course, await getSettings());
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hit = await lookupCourseSlug(slug);
  if (hit.kind === "redirect") permanentRedirect(`/courses/${hit.slug}`);
  if (hit.kind === "missing") notFound();
  const course = hit.course;
  const [settings, all, cats] = await Promise.all([getSettings(), getPublicCourses(), getPublicCategories()]);
  const related = course.relatedIds
    .map((id) => all.find((x) => x.id === id && x.status === "published"))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const category = cats.find((c) => c.id === course.categoryId);
  return <CourseView course={course} settings={settings} category={category} related={related} />;
}
