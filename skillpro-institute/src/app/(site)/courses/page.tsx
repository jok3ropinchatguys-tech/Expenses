import Link from "next/link";
import { getPublicCategories, getPublicCourses, getSettings } from "@/lib/data";
import { CourseRows } from "@/components/site/CourseRows";
import { Breadcrumbs, JsonLd, SectionLabel } from "@/components/ui";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "Courses",
  description: "All courses at Skill Pro Institute of Technology — Tally Prime, Goods and Services Tax, Income Tax, Tax Deducted at Source, Payroll, Microsoft Office, Advanced Excel and combined diploma programs.",
  path: "/courses",
});

export default async function CoursesPage() {
  const [courses, cats, s] = await Promise.all([getPublicCourses(), getPublicCategories(), getSettings()]);
  const placed = new Set(cats.flatMap((c) => c.courses.map((x) => x.id)));
  const uncategorised = courses.filter((c) => !placed.has(c.id));
  return (
    <div className="wrap py-12 sm:py-16">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }])} />
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Courses" }]} />
      <h1 className="mt-6 max-w-[20ch]">Courses and fees</h1>
      <p className="mt-4 max-w-[60ch] text-lg">Pick a course to see its outline, duration and fee. Not sure where to start? <Link href="/contact">Ask us</Link>.</p>
      {courses.length === 0 && <p className="mt-10">Courses will be listed here shortly. Please <Link href="/contact">contact us</Link> for the current list.</p>}
      {cats.length > 1 && (
        <nav aria-label="Course categories" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-y border-rule py-3 text-sm font-semibold">
          {cats.map((c) => <a key={c.id} href={`#${c.slug}`}>{c.name}</a>)}
        </nav>
      )}
      {cats.map((cat, i) => (
        <section key={cat.id} id={cat.slug} className="mt-14 scroll-mt-6 grid gap-6 lg:grid-cols-[0.7fr_1.3fr] lg:gap-12" aria-labelledby={`${cat.slug}-h`}>
          <div>
            <SectionLabel n={String(i + 1).padStart(2, "0")}>Area</SectionLabel>
            <h2 id={`${cat.slug}-h`}><Link href={`/categories/${cat.slug}`} className="!text-[#f6f1e6] no-underline hover:!text-brand">{cat.name}</Link></h2>
            {cat.description && <p className="mt-3 text-muted">{cat.description}</p>}
          </div>
          <CourseRows courses={cat.courses} showSummary />
        </section>
      ))}
      {uncategorised.length > 0 && (
        <section className="mt-14"><h2 className="mb-5">More courses</h2><CourseRows courses={uncategorised} showSummary /></section>
      )}
      <p className="mt-12 max-w-[70ch] text-sm text-muted">Fees are as entered by {s.instituteName}. Promotional fees can change, so please confirm the current fee when you enquire.</p>
    </div>
  );
}
