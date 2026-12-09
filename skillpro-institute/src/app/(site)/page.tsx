import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { getPublicCategories, getPublicCourses, getPublicFaqs, getSettings } from "@/lib/data";
import { FaqList, FeeInline, JsonLd, SectionLabel } from "@/components/ui";
import { CourseRows } from "@/components/site/CourseRows";
import { Markdown } from "@/lib/markdown";
import { faqLd, organizationLd, pageMetadata, websiteLd } from "@/lib/seo";
import { telHref } from "@/lib/format";
import { Hero3D } from "@/components/site/Hero3D";

export const revalidate = 300;

export async function generateMetadata() {
  const s = await getSettings();
  return pageMetadata({ title: s.seo.title, description: s.seo.description, path: "/", image: s.seo.ogImage });
}

export default async function HomePage() {
  const [s, courses, categories, faqs] = await Promise.all([getSettings(), getPublicCourses(), getPublicCategories(), getPublicFaqs()]);
  const live = courses.filter((c) => c.status === "published");
  const featured = live.filter((c) => c.featured).slice(0, 4);
  const ledger = live.slice(0, 8);
  const outlineCourse = live.find((c) => c.featured && c.modules.length) ?? live.find((c) => c.modules.length);
  const homeFaqs = faqs.slice(0, 5);
  const phones = [s.phone, s.phoneSecondary].filter(Boolean);

  return (
    <>
      <JsonLd data={organizationLd(s)} />
      <JsonLd data={websiteLd(s)} />
      {homeFaqs.length > 0 && <JsonLd data={faqLd(homeFaqs)} />}

      {/* Hero: statement on the left, the real course/fee ledger on the right */}
      <section className="border-b border-rule bg-white">
        <div className="wrap grid gap-10 py-12 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:py-16">
          <div className="self-center">
            {s.hero.eyebrow && <p className="folio">{s.hero.eyebrow}</p>}
            <h1>{s.hero.title}</h1>
            <p className="mt-5 max-w-[52ch] text-lg text-ink">{s.hero.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/courses" className="btn btn-primary">
                {s.hero.primaryCta} <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/contact" className="btn btn-secondary">
                {s.hero.secondaryCta}
              </Link>
            </div>
            {phones.length > 0 && (
              <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
                <Phone size={16} aria-hidden="true" className="text-brand" />
                <span>Admissions &amp; enquiries:</span>
                {phones.map((p) => (
                  <a key={p} href={telHref(p)} className="num font-bold text-navy underline-offset-4 hover:underline">
                    {p}
                  </a>
                ))}
              </p>
            )}
          </div>

          <div className="self-stretch overflow-hidden border border-rule"><Hero3D /></div>
        </div>
      </section>

      {ledger.length > 0 && (
        <section className="border-b border-rule bg-white py-10" aria-labelledby="ledger-h">
          <div className="wrap">
          {ledger.length > 0 && (
            <div className="border border-navy">
              <div className="flex items-baseline justify-between bg-navy px-5 py-3 text-white">
                <h2 id="ledger-h" className="!text-base !font-bold !text-white">Programs &amp; fees</h2>
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/75">Course ledger</span>
              </div>
              <ul className="grid px-5 md:grid-cols-2 md:gap-x-10">
                {ledger.map((c) => (
                  <li key={c.id} className="ledger-row">
                    <Link href={`/courses/${c.slug}`} className="min-w-0 !text-navy no-underline hover:!text-brand">
                      <span className="block truncate font-display font-bold">{c.title}</span>
                      {c.duration && <span className="block truncate text-xs text-muted">{c.duration}</span>}
                    </Link>
                    <FeeInline fee={c.fee} />
                  </li>
                ))}
              </ul>
              <div className="border-t-[3px] border-double border-navy px-5 py-3 text-sm">
                <Link href="/courses" className="font-semibold">All courses and fee details →</Link>
              </div>
            </div>
          )}
          </div>
        </section>
      )}

      {/* Course areas: ruled columns, not cards */}
      {categories.length > 0 && (
        <section className="section" aria-labelledby="areas-h">
          <div className="wrap">
            <SectionLabel n="01">Course areas</SectionLabel>
            <h2 id="areas-h" className="max-w-[24ch]">Choose the part of the job you want to be good at</h2>
            <div className="mt-10 grid gap-x-10 gap-y-10 border-t border-navy pt-8 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
              {categories.map((cat, i) => (
                <div key={cat.id} className={i === 0 ? "lg:pr-6" : ""}>
                  <p className="num font-display text-sm font-bold text-brand">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-1 !text-xl"><Link href={`/categories/${cat.slug}`} className="!text-navy no-underline hover:!text-brand">{cat.name}</Link></h3>
                  {cat.description && <p className="mt-2 text-[0.95rem] text-muted">{cat.description}</p>}
                  <ul className="mt-4 space-y-1.5 text-[0.95rem]">
                    {cat.courses.slice(0, 6).map((c) => (
                      <li key={c.id}><Link href={`/courses/${c.slug}`}>{c.title}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured: admin-selected courses only */}
      {featured.length > 0 && (
        <section className="section bg-surface" aria-labelledby="featured-h">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel n="02">Featured courses</SectionLabel>
              <h2 id="featured-h">Where most learners begin</h2>
              <p className="mt-4 max-w-[40ch] text-muted">Fees are shown as entered by the institute and may change; confirm the current fee when you enquire.</p>
            </div>
            <CourseRows courses={featured} showSummary />
          </div>
        </section>
      )}

      {/* Why learn here — only the institute's own, approved points */}
      {s.whyLearn.items.length > 0 && (
        <section className="section" aria-labelledby="why-h">
          <div className="wrap grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <SectionLabel n="03">Why learn here</SectionLabel>
              <h2 id="why-h" className="max-w-[26ch]">{s.whyLearn.title}</h2>
              <dl className="mt-8 divide-y divide-rule border-y border-rule">
                {s.whyLearn.items.map((it) => (
                  <div key={it.id} className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-8">
                    <dt className="font-display text-lg font-bold text-navy">{it.title}</dt>
                    <dd>{it.body}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {s.learningApproach.body && (
              <div className="self-start bg-navy p-7 text-white">
                <h3 className="!text-white">{s.learningApproach.title}</h3>
                <Markdown source={s.learningApproach.body} className="mt-4 !text-white/90 [&_strong]:!text-white" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* How a syllabus reads: a real course outline */}
      {outlineCourse && (
        <section className="section border-t border-rule bg-surface" aria-labelledby="outline-h">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel n="04">Course structure</SectionLabel>
              <h2 id="outline-h">Know what you will cover before you enrol</h2>
              <p className="mt-4 max-w-[42ch] text-muted">Every course page lists its outline as plain text, with the syllabus infographic or PDF alongside when the institute provides one.</p>
              <Link href={`/courses/${outlineCourse.slug}`} className="btn btn-secondary mt-6">See the {outlineCourse.title} outline</Link>
            </div>
            <div className="border border-rule bg-white p-6 sm:p-8">
              <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-brand">{outlineCourse.title}{outlineCourse.duration ? ` · ${outlineCourse.duration}` : ""}</p>
              <ol className="mt-4 divide-y divide-rule">
                {outlineCourse.modules.slice(0, 6).map((m, i) => (
                  <li key={m.id} className="grid grid-cols-[2.5rem_1fr] py-3">
                    <span className="num font-display font-bold text-brand">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-semibold text-navy">{m.title}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      {homeFaqs.length > 0 && (
        <section className="section" aria-labelledby="faq-h">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel n="05">Questions</SectionLabel>
              <h2 id="faq-h">Common questions</h2>
              <Link href="/faq" className="mt-4 inline-block font-semibold">All FAQs →</Link>
            </div>
            <FaqList items={homeFaqs} />
          </div>
        </section>
      )}

      <section className="bg-brand text-white" aria-labelledby="cta-h">
        <div className="wrap flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <h2 id="cta-h" className="!text-white">Not sure which course fits? Ask us.</h2>
            <p className="mt-2 text-white/90">Tell us what you want to do and we will point you to the right program.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="btn btn-light">Send an enquiry</Link>
            {phones[0] && <a href={telHref(phones[0])} className="btn btn-ghost-light num">Call {phones[0]}</a>}
          </div>
        </div>
      </section>
    </>
  );
}
