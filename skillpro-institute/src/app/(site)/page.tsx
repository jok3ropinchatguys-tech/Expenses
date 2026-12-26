import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublicCategories, getPublicCourses, getSettings } from "@/lib/data";
import { JsonLd } from "@/components/ui";
import { organizationLd, pageMetadata, websiteLd } from "@/lib/seo";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Photos are royalty-free (Unsplash licence). Panels follow the institute's own course categories. */
const PANELS: { slug: string; image: string; alt: string }[] = [
  { slug: "accounting-taxation-payroll", image: "accounting.webp", alt: "Hand using a calculator beside accounting papers" },
  { slug: "office-productivity", image: "office.webp", alt: "Laptop showing a business data dashboard with charts" },
  { slug: "software-development", image: "software.webp", alt: "Program code on a computer screen" },
  { slug: "communication", image: "communication.webp", alt: "Students learning together in a classroom" },
];

export const revalidate = 300;

export async function generateMetadata() {
  const s = await getSettings();
  return pageMetadata({ title: s.seo.title, description: s.seo.description, path: "/", image: s.seo.ogImage });
}

export default async function HomePage() {
  const [s, courses, categories] = await Promise.all([getSettings(), getPublicCourses(), getPublicCategories()]);
  const live = courses.filter((c) => c.status === "published");
  const panels = PANELS.map((p) => {
    const cat = categories.find((c) => c.slug === p.slug);
    return cat ? { ...p, cat, count: live.filter((c) => c.categoryId === cat.id).length } : null;
  }).filter((x): x is NonNullable<typeof x> => x !== null);
  const combined = categories.find((c) => c.slug === "combined-diploma-programs");

  return (
    <>
      <JsonLd data={organizationLd(s)} />
      <JsonLd data={websiteLd(s)} />
      <h1 className="sr-only">{s.instituteName}: {s.hero.title}</h1>

      <section aria-label="Choose what you want to learn" className="gateway">
        {panels.map((p, i) => (
          <Link key={p.slug} href={`/categories/${p.slug}`} className="gateway-panel group" style={{ ["--i" as string]: i }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${base}/panels/${p.image}`} alt={p.alt} width={1200} height={1500} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
            <span className="gateway-shade" aria-hidden="true" />
            <span className="gateway-copy">
              <span className="gateway-count">{p.count} {p.count === 1 ? "course" : "courses"}</span>
              <span className="gateway-title">{p.cat.name}</span>
              <span className="gateway-desc">{p.cat.description}</span>
              <span className="gateway-btn">Explore <ArrowRight size={16} aria-hidden="true" /></span>
            </span>
          </Link>
        ))}
      </section>

      <nav aria-label="More" className="gateway-links">
        <div className="wrap flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-5 font-display text-sm font-bold uppercase tracking-[0.12em]">
          {combined && <Link href={`/categories/${combined.slug}`}>{combined.name}</Link>}
          <Link href="/learning-paths">Learning paths</Link>
          <Link href="/batches">Batches</Link>
          <Link href="/demo-class">Free demo class</Link>
          <Link href="/course-finder">Find my course</Link>
          <Link href="/contact">Contact</Link>
        </div>
      </nav>
    </>
  );
}
