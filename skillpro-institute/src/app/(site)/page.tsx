import Link from "next/link";
import { ArrowRight, Award, BookOpen, Calculator, FileSpreadsheet, FileText, GraduationCap, Laptop, Landmark, Layers, MessageCircle, Percent, Phone, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getPublicCategories, getPublicCourses, getPublicFaqs, getSettings } from "@/lib/data";
import { FaqList, FeeInline, JsonLd, SectionLabel } from "@/components/ui";
import { CourseRows } from "@/components/site/CourseRows";
import { Markdown } from "@/lib/markdown";
import { faqLd, organizationLd, pageMetadata, websiteLd } from "@/lib/seo";
import { telHref } from "@/lib/format";
import { Hero3D } from "@/components/site/Hero3D";
import { CountUp } from "@/components/site/CountUp";
import { Spotlight } from "@/components/site/Spotlight";
import { Magnetic } from "@/components/site/Magnetic";
import { CourseArt } from "@/components/site/CourseArt";
import { courseArt } from "@/lib/course-art";
import { Tilt } from "@/components/site/Tilt";
import { FadeIn } from "@/components/site/FadeIn";
import { PricingSection, type PricingPlan } from "@/components/ui/pricing-section";
import { StaggerTestimonials } from "@/components/ui/stagger-testimonials";
import { SAMPLE_TESTIMONIALS, TESTIMONIALS } from "@/lib/testimonials";
import { motifFor, type Motif } from "@/lib/motif";
import { formatMoney } from "@/lib/format";
import { parseBatches } from "@/lib/batches";
import { BatchList } from "@/components/site/BatchList";

const STRIP: { icon: LucideIcon; label: string }[] = [
  { icon: GraduationCap, label: "Practical training" },
  { icon: Award, label: "Certification" },
  { icon: Users, label: "Career support" },
  { icon: Laptop, label: "Flexible online batches" },
  { icon: BookOpen, label: "Real-world scenarios" },
  { icon: MessageCircle, label: "One-to-one catch-up" },
  { icon: Percent, label: "Referral discount" },
];
const MOTIF_ICON: Record<Motif, LucideIcon> = { tally: Calculator, gst: Percent, "income-tax": FileText, tds: Landmark, payroll: Users, office: FileSpreadsheet, excel: FileSpreadsheet, stack: Layers };


export const revalidate = 300;

export async function generateMetadata() {
  const s = await getSettings();
  return pageMetadata({ title: s.seo.title, description: s.seo.description, path: "/", image: s.seo.ogImage });
}

export default async function HomePage() {
  const [s, courses, categories, faqs] = await Promise.all([getSettings(), getPublicCourses(), getPublicCategories(), getPublicFaqs()]);
  const live = courses.filter((c) => c.status === "published");
  const popular = [...live].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 6);
  const combinedSlug = categories.find((c) => c.slug === "combined-diploma-programs");
  const isCombined = (c: (typeof live)[number]) => Boolean(combinedSlug && c.categoryId === combinedSlug.id);
  const toPlan = (c: (typeof live)[number]): PricingPlan => ({
    slug: c.slug,
    name: c.title,
    description: c.summary,
    amount: c.fee.kind === "exact" || c.fee.kind === "starting" ? c.fee.amount : null,
    currency: c.fee.kind === "exact" || c.fee.kind === "starting" ? c.fee.currency : "INR",
    featured: c.featured,
    fee: c.fee,
    facts: [
      c.duration ? { icon: "clock" as const, text: c.duration } : null,
      c.deliveryMode ? { icon: "mode" as const, text: c.deliveryMode } : null,
      c.certificateInfo ? { icon: "cert" as const, text: c.certificateInfo } : null,
    ].filter((x): x is NonNullable<typeof x> => x !== null),
    includes: c.modules.slice(0, 4).map((m) => m.title),
  });
  const pick = (list: typeof live) => [...list].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3).map(toPlan);
  const pricingGroups = [
    { label: "Individual courses", plans: pick(live.filter((c) => !isCombined(c))) },
    { label: "Combined programs", plans: pick(live.filter(isCombined)) },
  ];
  const priceNote = live.flatMap((c) => (c.fee.kind === "exact" || c.fee.kind === "starting" || c.fee.kind === "enquire" ? [c.fee.note] : [])).find(Boolean);
  const amounts = live.flatMap((c) => (c.fee.kind === "exact" || c.fee.kind === "starting" ? [c.fee.amount] : []));
  const stats = [
    { value: live.length, label: "Programs", currency: undefined as string | undefined },
    { value: live.filter(isCombined).length, label: "Combined diplomas", currency: undefined as string | undefined },
    ...(amounts.length ? [{ value: Math.min(...amounts), label: "Fees start from", currency: "INR" as string | undefined }] : []),
    { value: new Set(live.map((c) => c.certificateInfo).filter(Boolean)).size, label: "Certificate levels", currency: undefined as string | undefined },
  ];
  const preview = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";
  const reviewsAreSamples = TESTIMONIALS.length < 3 && preview;
  const reviews = TESTIMONIALS.length >= 3 ? TESTIMONIALS : reviewsAreSamples ? SAMPLE_TESTIMONIALS : [];
  const words = s.hero.title.trim().split(/\s+/);
  const head = words.slice(0, -3).join(" ");
  const tail = words.slice(-3).join(" ");
  const outlineCourse = live.find((c) => c.featured && c.modules.length) ?? live.find((c) => c.modules.length);
  const homeFaqs = faqs.slice(0, 5);
  const phones = [s.phone, s.phoneSecondary].filter(Boolean);

  return (
    <>
      <JsonLd data={organizationLd(s)} />
      <JsonLd data={websiteLd(s)} />
      {homeFaqs.length > 0 && <JsonLd data={faqLd(homeFaqs)} />}

      {/* Hero */}
      <Spotlight className="overflow-hidden bg-[linear-gradient(110deg,#ffffff_0%,#f2f7fd_55%,#dbe8fa_100%)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="drift absolute left-[6%] top-[14%] h-24 w-24 rounded-full border-[10px] border-accent/15" />
        <span className="drift absolute right-[8%] top-[10%] h-14 w-14 rounded-xl bg-accent/10 [animation-delay:-4s]" />
        <span className="drift absolute bottom-[12%] left-[44%] h-10 w-10 rounded-full bg-brand/10 [animation-delay:-8s]" />
        <span className="drift absolute bottom-[8%] right-[26%] h-20 w-20 rotate-12 rounded-2xl border-[8px] border-brand/10 [animation-delay:-2s]" />
      </div>
      <section className="relative">
        <div className="wrap grid items-center gap-8 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
          <div>
            {s.hero.eyebrow && <p className="folio !text-navy">{s.hero.eyebrow}<span aria-hidden="true" className="hidden" /></p>}
            <h1 className="!text-[clamp(2.2rem,1.3rem+3.6vw,3.9rem)] !leading-[1.08]">
              {head} <mark className="rounded-sm bg-[#cfe1fa] px-2 text-navy [box-decoration-break:clone]"><span className="shine-text">{tail}</span></mark>
            </h1>
            <p className="mt-5 max-w-[50ch] text-lg text-ink">{s.hero.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic><Link href="/courses" className="btn btn-primary !rounded-md">{s.hero.primaryCta} <ArrowRight size={18} aria-hidden="true" /></Link></Magnetic>
              <Magnetic><Link href="/contact" className="btn btn-secondary !rounded-md">{s.hero.secondaryCta}</Link></Magnetic>
            </div>
            {phones.length > 0 && (
              <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
                <Phone size={16} aria-hidden="true" className="text-brand" />
                <span>Admissions &amp; enquiries:</span>
                {phones.map((p) => <a key={p} href={telHref(p)} className="num font-bold text-navy underline-offset-4 hover:underline">{p}</a>)}
              </p>
            )}
          </div>
          <div className="min-h-[360px] overflow-hidden rounded-2xl border border-white/80 bg-white/60 shadow-[0_20px_60px_-20px_rgba(16,36,62,0.35)] backdrop-blur"><Hero3D /></div>
        </div>
      </section></Spotlight>

      {live.length > 0 && (
        <div aria-hidden="true" className="marquee overflow-hidden border-y border-rule bg-white py-3">
          <div className="marquee-track flex w-max gap-10 whitespace-nowrap font-display text-sm font-bold uppercase tracking-[0.14em] text-brand">
            {[...live, ...live].map((c, i) => <span key={i} className="flex items-center gap-10">{c.title}<span className="h-1.5 w-1.5 rounded-full bg-accent" /></span>)}
          </div>
        </div>
      )}

      {/* Feature strip */}
      <section aria-label="Highlights" className="relative z-10 -mt-1 bg-white">
        <div className="wrap">
          <ul className="grid grid-cols-2 divide-rule rounded-xl border border-rule bg-white py-5 shadow-sm sm:grid-cols-4 lg:grid-cols-7 lg:divide-x">
            {STRIP.map(({ icon: Icon, label }, i) => (
              <FadeIn as="li" key={label} delay={i * 70} className="group flex flex-col items-center gap-2 px-3 py-3 text-center">
                <Icon size={30} aria-hidden="true" className="text-navy transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:text-brand" />
                <span className="font-display text-sm font-bold leading-tight text-navy">{label}</span>
              </FadeIn>
            ))}
          </ul>
        </div>
      </section>

      {/* Popular programs */}
      {popular.length > 0 && (
        <section className="section" aria-labelledby="popular-h">
          <div className="wrap">
            <div className="flex items-end justify-between gap-4">
              <h2 id="popular-h" className="flex items-center gap-4">Our popular programs <span aria-hidden="true" className="hidden h-0.5 w-10 bg-accent sm:block" /></h2>
              <Link href="/courses" className="shrink-0 text-sm font-bold">View all programs →</Link>
            </div>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((c, idx) => {
                const m = motifFor(c.slug);
                const Icon = MOTIF_ICON[m];
                return (
                  <FadeIn as="li" key={c.id} delay={idx * 90}>
                    <Tilt max={6} className="h-full"><Link href={`/courses/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-rule bg-white text-ink no-underline shadow-sm transition-shadow hover:shadow-md">
                      {courseArt(c.slug) ? (
                        <CourseArt slug={c.slug} className="transition-transform duration-500 group-hover:scale-[1.03]" />
                      ) : (
                      <span aria-hidden="true" className="relative grid h-32 place-content-center bg-[linear-gradient(135deg,#10243e_0%,#1557b0_100%)]">
                        <span className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,#fff_0,transparent_40%),radial-gradient(circle_at_85%_90%,#2f80ed_0,transparent_35%)]" />
                        <Icon size={46} strokeWidth={1.5} className="float-y relative text-white" />
                      </span>
                      )}
                      <span className="flex flex-1 flex-col p-4">
                        <span className="font-display text-lg font-bold text-navy group-hover:text-brand">{c.title}</span>
                        <span className="mt-1 line-clamp-2 text-sm text-muted">{c.summary}</span>
                        <span className="mt-auto flex items-center justify-between pt-4 text-sm">
                          <span className="text-muted">{c.duration}</span>
                          <FeeInline fee={c.fee} course={{ slug: c.slug, title: c.title }} />
                        </span>
                      </span>
                    </Link></Tilt>
                  </FadeIn>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Why choose: figures are computed from the live course data */}
      <section className="bg-navy text-white" aria-labelledby="why-h">
        <FadeIn className="wrap grid gap-10 py-14 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <h2 id="why-h" className="flex items-center gap-4 !text-white">Why choose {s.shortName}? <span aria-hidden="true" className="hidden h-0.5 w-10 bg-accent sm:block" /></h2>
            <p className="mt-4 max-w-[46ch] text-white/85">{s.description}</p>
            <Magnetic className="mt-6"><Link href="/about" className="btn btn-light !rounded-md">Learn more</Link></Magnetic>
          </div>
          <dl className="grid grid-cols-2 gap-px bg-white/15 sm:grid-cols-4">
            {stats.map((st) => (
              <div key={st.label} className="bg-navy px-4 py-6 text-center transition-colors hover:bg-[#17335a]">
                <dd className="font-display text-3xl font-extrabold text-[#8fbaff]"><CountUp value={st.value} currency={st.currency} /></dd>
                <dt className="mt-1 text-sm text-white/85">{st.label}</dt>
              </div>
            ))}
          </dl>
        </FadeIn>
      </section>

      {pricingGroups.some((g) => g.plans.length > 0) && <PricingSection groups={pricingGroups.filter((g) => g.plans.length > 0)} note={priceNote} />}

      <section className="wrap py-14" aria-labelledby="tools-h">
        <FadeIn>
          <h2 id="tools-h" className="mb-8">Plan your learning</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { href: "/course-finder", t: "Find my course", d: "Answer 3 quick questions and get a suggestion." },
              { href: "/fee-comparison", t: "Compare fees", d: "See what a combined program saves against separate courses." },
              { href: "/demo-class", t: "Free demo class", d: "Try a class before you decide. Pick a time that suits you." },
            ].map((x) => (
              <Tilt key={x.href}><Link href={x.href} className="block h-full rounded-2xl border border-rule bg-white p-6 !no-underline transition hover:border-accent"><p className="text-xl font-bold text-navy">{x.t}</p><p className="mt-2 text-muted">{x.d}</p><span className="mt-4 inline-flex items-center gap-2 font-semibold text-accent">Open <ArrowRight size={16} aria-hidden="true" /></span></Link></Tilt>
            ))}
          </div>
          <h3 className="mb-4 mt-12 text-xl">Next batches</h3>
          <BatchList batches={parseBatches(s.batches ?? "")} limit={4} />
          <p className="mt-4"><Link href="/batches" className="font-semibold">All batches →</Link></p>
        </FadeIn>
      </section>

      {/* Why learn here — only the institute's own, approved points */}
      {s.whyLearn.items.length > 0 && (
        <section className="section" aria-labelledby="whyl-h">
          <div className="wrap grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <SectionLabel n="01">Why learn here</SectionLabel>
              <h2 id="whyl-h" className="max-w-[26ch]">{s.whyLearn.title}</h2>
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
              <div className="self-start rounded-xl bg-navy p-7 text-white">
                <h3 className="!text-white">{s.learningApproach.title}</h3>
                <Markdown source={s.learningApproach.body} className="mt-4 !text-white/90 [&_strong]:!text-white" />
              </div>
            )}
          </div>
        </section>
      )}

      {reviews.length >= 3 && (
        <section className="bg-surface py-14" aria-labelledby="reviews-h">
          <div className="wrap">
            <h2 id="reviews-h" className="flex items-center gap-4">What our students say <span aria-hidden="true" className="hidden h-0.5 w-10 bg-accent sm:block" /></h2>
            {reviewsAreSamples && <p className="mt-2 text-sm text-muted">Design preview: these cards are layout samples, not real reviews.</p>}
          </div>
          <StaggerTestimonials items={reviews} sample={reviewsAreSamples} />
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
