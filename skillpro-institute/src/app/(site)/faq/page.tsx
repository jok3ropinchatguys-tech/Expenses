import { getPublicFaqs } from "@/lib/data";
import { Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { breadcrumbLd, faqLd, pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Frequently asked questions",
  description: "Answers about courses, fees, certificates, batches, location and how to enquire at Skill Pro Institute of Technology.",
  path: "/faq",
});

export default async function FaqPage() {
  const faqs = await getPublicFaqs();
  return (
    <div className="wrap py-12 sm:py-16">
      {faqs.length > 0 && <JsonLd data={faqLd(faqs)} />}
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }])} />
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "FAQ" }]} />
      <h1 className="mt-6">Frequently asked questions</h1>
      <div className="mt-10 max-w-3xl">
        {faqs.length ? <FaqList items={faqs} headingLevel={2} /> : <p>Questions and answers will be added soon. Please use the contact page to ask us directly.</p>}
      </div>
    </div>
  );
}
