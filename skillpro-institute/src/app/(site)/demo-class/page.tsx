import { getPublicCourses, getSettings } from "@/lib/data";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Breadcrumbs } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Book a free demo class", description: "Request a free demo class at Skill Pro Institute of Technology.", path: "/demo-class" });

export default async function Page({ searchParams }: { searchParams: Promise<{ course?: string; batch?: string }> }) {
  const { course, batch } = await searchParams;
  const [s, courses] = await Promise.all([getSettings(), getPublicCourses()]);
  const open = courses.filter((c) => c.status === "published");
  const pre = open.find((c) => c.slug === course);
  const msg = `Free demo class request${batch ? ` for ${batch.slice(0, 120)}` : ""}. Preferred day and time: `;
  return (
    <div className="wrap py-12 sm:py-16">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Free demo class" }]} />
      <h1 className="mt-6">Book a free demo class</h1>
      <p className="mt-4 max-w-[58ch] text-lg">Tell us when suits you. We will confirm the demo time by the method you choose.</p>
      <div className="mt-10 max-w-2xl"><EnquiryForm courses={open.map((c) => ({ id: c.id, title: c.title }))} defaultCourseId={pre?.id} defaultMessage={msg} notice={s.enquiryNotice} /></div>
    </div>
  );
}
