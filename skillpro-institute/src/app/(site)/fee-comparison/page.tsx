import Link from "next/link";
import { getPublicCategories, getPublicCourses } from "@/lib/data";
import { FeeCompare } from "@/components/site/FeeCompare";
import { Breadcrumbs } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Combined program fee comparison",
  description: "See how much a combined program costs compared with buying its courses one by one.",
  path: "/fee-comparison",
});

export default async function Page() {
  const [cats, all] = await Promise.all([getPublicCategories(), getPublicCourses()]);
  const combos = cats.find((c) => c.slug === "combined-diploma-programs")?.courses ?? [];
  const blocks = combos.map((c) => <FeeCompare key={c.id} combo={c} all={all} />).filter(Boolean);
  return (
    <div className="wrap py-12 sm:py-16">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Fee comparison" }]} />
      <h1 className="mt-6">Combined program or separate courses?</h1>
      <p className="mt-4 max-w-[58ch] text-lg">Totals are calculated from the fees currently shown on each course page.</p>
      <div className="mt-10 grid max-w-4xl gap-6">{blocks.length ? blocks : <p>Fee comparisons appear here once combined-program fees are published. <Link href="/contact">Ask us</Link>.</p>}</div>
    </div>
  );
}
