import { getPublicCourses } from "@/lib/data";
import { CourseFinder } from "@/components/site/CourseFinder";
import { Breadcrumbs } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Course finder",
  description: "Answer three quick questions and get a course suggestion from Skill Pro Institute of Technology.",
  path: "/course-finder",
});

export default async function Page() {
  const courses = (await getPublicCourses()).filter((c) => c.status === "published");
  const items = courses.map((c) => ({ slug: c.slug, title: c.title, summary: c.summary, duration: c.duration, fee: c.fee.kind === "exact" || c.fee.kind === "starting" ? (c.fee.kind === "starting" ? "from " : "") + formatMoney(c.fee.amount, c.fee.currency) : undefined }));
  return (
    <div className="wrap py-12 sm:py-16">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Course finder" }]} />
      <h1 className="mt-6">Find the right course</h1>
      <p className="mt-4 max-w-[58ch] text-lg">Three quick questions. The suggestion is a starting point, so feel free to ask us about anything else.</p>
      <div className="mt-10 max-w-2xl"><CourseFinder courses={items} /></div>
    </div>
  );
}
