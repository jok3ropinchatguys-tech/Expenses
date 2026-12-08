import { notFound } from "next/navigation";
import Link from "next/link";
import { getPublicCategories } from "@/lib/data";
import { CourseRows } from "@/components/site/CourseRows";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";
import { markdownToPlain, truncate } from "@/lib/markdown";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getPublicCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = (await getPublicCategories()).find((c) => c.slug === slug);
  if (!cat) return { title: "Category not found", robots: { index: false } };
  return pageMetadata({
    title: `${cat.name} courses`,
    description: truncate(markdownToPlain(cat.description) || `${cat.name} courses at Skill Pro Institute of Technology.`, 158),
    path: `/categories/${cat.slug}`,
  });
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = (await getPublicCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <div className="wrap py-12 sm:py-16">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }, { name: cat.name, path: `/categories/${cat.slug}` }])} />
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Courses", href: "/courses" }, { name: cat.name }]} />
      <h1 className="mt-6 max-w-[22ch]">{cat.name}</h1>
      {cat.description && <p className="mt-4 max-w-[60ch] text-lg">{cat.description}</p>}
      <div className="mt-10"><CourseRows courses={cat.courses} showSummary /></div>
      <p className="mt-10"><Link href="/contact" className="btn btn-primary">Enquire about these courses</Link></p>
    </div>
  );
}
