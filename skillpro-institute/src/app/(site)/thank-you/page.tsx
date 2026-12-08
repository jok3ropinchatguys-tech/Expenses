import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Enquiry received", robots: { index: false, follow: false } };

export default async function ThankYou() {
  const s = await getSettings();
  return (
    <div className="wrap py-20">
      <div className="max-w-xl border-l-4 border-ok pl-6">
        <CheckCircle2 className="text-ok" size={32} aria-hidden="true" />
        <h1 className="mt-4">Your enquiry has been received</h1>
        <p className="mt-4 text-lg">Thank you. It has been saved, and the institute will contact you using the method you chose.</p>
        {s.phone && <p className="mt-2">For anything urgent, call <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="num font-bold">{s.phone}</a>.</p>}
        <p className="mt-8"><Link href="/courses" className="btn btn-primary">Browse courses</Link></p>
      </div>
    </div>
  );
}
