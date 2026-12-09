import Link from "next/link";
import { getSettings } from "@/lib/data";
import { parseBatches } from "@/lib/batches";
import { BatchList } from "@/components/site/BatchList";
import { Breadcrumbs } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({ title: "Upcoming batches", description: "Upcoming batch start dates and seats at Skill Pro Institute of Technology.", path: "/batches" });

export default async function Page() {
  const s = await getSettings();
  return (
    <div className="wrap py-12 sm:py-16">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Batches" }]} />
      <h1 className="mt-6">Upcoming batches</h1>
      <p className="mt-4 max-w-[58ch] text-lg">Dates and seat counts are updated by the institute. Seats are not held until you confirm with us.</p>
      <div className="mt-10"><BatchList batches={parseBatches(s.batches ?? "")} /></div>
      <p className="mt-10"><Link href="/demo-class" className="btn btn-primary">Book a free demo class</Link></p>
    </div>
  );
}
