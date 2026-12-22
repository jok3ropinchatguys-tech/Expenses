import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getPublicCourses, getSettings } from "@/lib/data";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { breadcrumbLd, organizationLd, pageMetadata } from "@/lib/seo";
import { telHref, waLink } from "@/lib/format";

export const metadata = pageMetadata({
  title: "Contact and enquiry",
  description: "Contact Skill Pro Institute of Technology: phone, email, address and an enquiry form for course details and fees.",
  path: "/contact",
});

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course: courseSlug } = await searchParams;
  const [s, courses] = await Promise.all([getSettings(), getPublicCourses()]);
  const open = courses.filter((c) => c.status === "published");
  const preselect = open.find((c) => c.slug === courseSlug);
  const address = [s.addressLine, s.city, [s.state, s.postalCode].filter(Boolean).join(" "), s.country].filter(Boolean).join(", ");
  const phones = [s.phone, s.phoneSecondary].filter(Boolean);

  return (
    <div className="wrap py-12 sm:py-16">
      <JsonLd data={organizationLd(s)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])} />
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Contact" }]} />
      <h1 className="mt-6">Contact {s.shortName}</h1>
      <p className="mt-4 max-w-[58ch] text-lg">Ask about a course, its fee details or the next batch. We will reply by the method you choose.</p>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <section aria-labelledby="enquire-h">
          <h2 id="enquire-h" className="mb-6">Send an enquiry</h2>
          <EnquiryForm courses={open.map((c) => ({ id: c.id, title: c.title }))} defaultCourseId={preselect?.id} notice={s.enquiryNotice} />
        </section>

        <section aria-labelledby="details-h">
          <h2 id="details-h" className="mb-6">Institute details</h2>
          <div className="border-t border-navy">
            <ul className="divide-y divide-rule">
              <li className="flex gap-4 py-4"><MapPin className="mt-1 shrink-0 text-brand" size={20} aria-hidden="true" /><address className="not-italic"><strong className="text-navy">{s.instituteName}</strong><br />{address}</address></li>
              {phones.length > 0 && (
                <li className="flex gap-4 py-4"><Phone className="mt-1 shrink-0 text-brand" size={20} aria-hidden="true" /><span>{phones.map((p) => <a key={p} href={telHref(p)} className="num block font-semibold">{p}</a>)}</span></li>
              )}
              {s.whatsapp && (
                <li className="flex gap-4 py-4"><MessageCircle className="mt-1 shrink-0 text-brand" size={20} aria-hidden="true" /><a href={waLink(s.whatsapp, `Hello ${s.shortName}, I would like to know more about your courses.`)} rel="noopener noreferrer" className="font-semibold">Chat on WhatsApp</a></li>
              )}
              {s.email && (
                <li className="flex gap-4 py-4"><Mail className="mt-1 shrink-0 text-brand" size={20} aria-hidden="true" /><a href={`mailto:${s.email}`} className="font-semibold">{s.email}</a></li>
              )}
              {s.hours && (
                <li className="flex gap-4 py-4"><Clock className="mt-1 shrink-0 text-brand" size={20} aria-hidden="true" /><span className="whitespace-pre-line">{s.hours}</span></li>
              )}
            </ul>
          </div>
          {s.mapsEmbedUrl && /^https:\/\/www\.google\.com\/maps\/embed/.test(s.mapsEmbedUrl) && (
            <iframe title={`Map showing ${s.instituteName}`} src={s.mapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-6 h-72 w-full border border-rule" />
          )}
          {s.mapsUrl && <p className="mt-3"><a href={s.mapsUrl} rel="noopener noreferrer">Open in Google Maps</a></p>}
        </section>
      </div>
    </div>
  );
}
