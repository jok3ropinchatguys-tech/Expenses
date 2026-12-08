import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { FaqEditor } from "@/components/admin/FaqEditor";

export const metadata = { title: "General FAQs" };

export default async function FaqsAdmin() {
  await requireAdmin();
  const faqs = await getRepo().listGeneralFaqs();
  return (
    <div className="max-w-3xl">
      <h1 className="!text-3xl">General FAQs</h1>
      <p className="mt-2 text-muted">Shown on the FAQ page and (the first five) on the homepage. Course-specific FAQs are edited inside each course.</p>
      <FaqEditor initial={faqs} />
    </div>
  );
}
