import Image from "next/image";
import Link from "next/link";
import { Download, ExternalLink } from "lucide-react";
import type { Category, PublicCourse, SiteSettings } from "@/lib/types";
import { Breadcrumbs, Fee, FaqList, JsonLd, SectionLabel } from "@/components/ui";
import { CourseRows } from "./CourseRows";
import { ToolsLearned } from "./ToolsLearned";
import { Tilt } from "./Tilt";
import { Reveal3D } from "./Reveal3D";
import { Markdown } from "@/lib/markdown";
import { breadcrumbLd, courseLd, faqLd } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { mediaUrl } from "@/lib/data";

/** The public course page. Also used (with `preview`) by the admin to show unpublished drafts. */
import { CourseArt } from "@/components/site/CourseArt";
import { courseGallery } from "@/lib/course-art";
import { waLink } from "@/lib/format";
import { FeeCompare } from "@/components/site/FeeCompare";

export function CourseView({
  course: c,
  settings,
  category,
  related,
  preview = false,
}: {
  course: PublicCourse;
  settings: SiteSettings;
  category?: Category;
  related: PublicCourse[];
  preview?: boolean;
}) {
  const facts: [string, string | undefined][] = [
    ["Duration", c.duration],
    ["Mode", c.deliveryMode],
    ["Level", c.level],
    ["Language", c.languages],
    ["Credential", c.certificateInfo],
    ["Eligibility", c.eligibility],
  ];
  const shownFacts = facts.filter((f): f is [string, string] => Boolean(f[1]));
  const info = mediaUrl(c.infographic?.path);
  const pdf = mediaUrl(c.syllabusPdf?.path);
  const cover = mediaUrl(c.cover?.path);
  const hasSyllabus = c.modules.length > 0;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Courses", href: "/courses" },
    ...(category ? [{ name: category.name, href: `/categories/${category.slug}` }] : []),
    { name: c.title },
  ];
  const enquireHref = `/contact?course=${encodeURIComponent(c.slug)}`;

  return (
    <article>
      {!preview && (
        <>
          <JsonLd data={courseLd(c, settings)} />
          <JsonLd data={breadcrumbLd(crumbs.map((x) => ({ name: x.name, path: x.href ?? `/courses/${c.slug}` })))} />
          {c.faqs.length > 0 && <JsonLd data={faqLd(c.faqs)} />}
        </>
      )}

      <header className="border-b border-rule bg-surface">
        <div className="wrap py-8 sm:py-12">
          <Breadcrumbs items={crumbs.map((x) => (preview ? { name: x.name } : x))} />
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-end">
            <div>
              <h1 className="max-w-[22ch]">{c.title}</h1>
              <p className="mt-4 max-w-[58ch] text-lg">{c.summary}</p>
              {!c.cover && <CourseArt slug={c.slug} priority className="mt-6 max-w-2xl rounded-xl border border-rule shadow-[0_20px_50px_-30px_rgba(11,47,107,0.5)]" />}
              {c.status === "unavailable" && (
                <p role="status" className="mt-5 inline-block border-l-4 border-navy bg-white px-4 py-2 font-semibold text-navy">
                  This course is not currently open for enrolment. Contact us to ask about upcoming batches.
                </p>
              )}
            </div>
            <Tilt><div className="border border-navy bg-white p-5">
              <Fee fee={c.fee} size="lg" course={{ slug: c.slug, title: c.title }} />
              <Link href={preview ? "#" : enquireHref} className="btn btn-gold mt-4 w-full">
                Enquire about this course
              </Link>
              {settings.whatsapp && (
                <a href={waLink(settings.whatsapp, `Hello ${settings.shortName}, I would like to know more about the ${c.title} course.`)} target="_blank" rel="noopener noreferrer" className="btn mt-3 w-full gap-2 border-[#25D366] bg-white !text-[#128C4A] hover:bg-[#25D366] hover:!text-white">
                  <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M16.04 3C8.84 3 3 8.83 3 16.02c0 2.3.6 4.55 1.75 6.53L3 29l6.62-1.73a13 13 0 0 0 6.42 1.64h.01c7.2 0 13.04-5.84 13.04-13.02C29.09 8.83 23.24 3 16.04 3zm5.87 23.7c-.32-.16-1.9-.94-2.2-1.05-.3-.1-.51-.16-.73.16-.21.32-.84 1.05-1.03 1.26-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6a9.7 9.7 0 0 1-1.79-2.22c-.19-.32-.02-.5.14-.66.15-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.76-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.85.4-.3.32-1.12 1.1-1.12 2.68 0 1.58 1.15 3.1 1.31 3.32.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.2 2.01.12.61-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.13-.3-.21-.62-.37z" /></svg>
                  Chat on WhatsApp
                </a>
              )}
            </div></Tilt>
          </div>
        </div>
      </header>

      <div className="wrap grid gap-12 py-12 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <div className="space-y-14">
          {c.description && (
            <section aria-labelledby="overview">
              <SectionLabel>Overview</SectionLabel>
              <h2 id="overview" className="sr-only">Course overview</h2>
              <Markdown source={c.description} className="text-[1.08rem]" />
            </section>
          )}

          {c.audience.length > 0 && (
            <section aria-labelledby="audience">
              <h2 id="audience">Who this course is for</h2>
              <ul className="mt-4 list-disc space-y-1.5 pl-5">{c.audience.map((a) => <li key={a}>{a}</li>)}</ul>
            </section>
          )}

          {c.outcomes.length > 0 && (
            <section aria-labelledby="outcomes">
              <h2 id="outcomes">What you will learn</h2>
              <ul className="mt-4 list-disc space-y-1.5 pl-5">{c.outcomes.map((a) => <li key={a}>{a}</li>)}</ul>
            </section>
          )}

          {hasSyllabus && (
            <section aria-labelledby="syllabus" id="syllabus-section">
              <h2 id="syllabus">Syllabus</h2>
              <ol className="mt-5 divide-y divide-rule border-y border-rule">
                {c.modules.map((m, i) => (
                  <Reveal3D key={m.id} delay={Math.min(i, 4) * 60} className="grid grid-cols-[3rem_1fr] gap-x-2 py-5">
                    <span className="num font-display text-lg font-extrabold text-brand">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{m.title}{m.duration && <span className="ml-2 text-sm font-medium text-muted">· {m.duration}</span>}</h3>
                      {m.description && <p className="mt-1 text-[0.97rem]">{m.description}</p>}
                      {m.topics.length > 0 && (
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.97rem]">{m.topics.map((t, ti) => <li key={ti}>{t}</li>)}</ul>
                      )}
                    </div>
                  </Reveal3D>
                ))}
              </ol>
            </section>
          )}

          {(info || pdf) && (
            <section aria-labelledby="structure">
              <h2 id="structure">Course structure</h2>
              {info && (
                <figure className="mt-5">
                  <a href={info} target="_blank" rel="noopener noreferrer" className="block border border-rule">
                    <Image src={info} alt={c.infographic?.alt || `${c.title} course structure`} width={1600} height={1200} sizes="(min-width:1024px) 720px, 100vw" className="h-auto w-full" />
                    <span className="sr-only">Open the full-size infographic in a new tab</span>
                  </a>
                  <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                    <span>{c.infographic?.caption}</span>
                    <a href={info} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold">
                      View full size <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </figcaption>
                </figure>
              )}
              {pdf && (
                <a href={pdf} target="_blank" rel="noopener noreferrer" className="btn btn-secondary mt-5">
                  <Download size={18} aria-hidden="true" /> Download syllabus (PDF)
                </a>
              )}
            </section>
          )}

          {c.tools.length > 0 && (
            <section aria-labelledby="tools">
              <h2 id="tools">Tools covered</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {c.tools.map((t) => <li key={t} className="border border-rule px-3 py-1 text-[0.95rem] font-semibold text-navy">{t}</li>)}
              </ul>
            </section>
          )}

          {c.trainerName && (
            <section aria-labelledby="trainer">
              <h2 id="trainer">Trainer</h2>
              <p className="mt-3 font-display text-lg font-bold text-navy">{c.trainerName}</p>
              {c.trainerBio && <p className="mt-1 max-w-[62ch]">{c.trainerBio}</p>}
            </section>
          )}

          {c.faqs.length > 0 && (
            <section aria-labelledby="faqs">
              <h2 id="faqs" className="mb-5">Frequently asked questions</h2>
              <FaqList items={c.faqs} />
            </section>
          )}

          {courseGallery(c.slug).length > 0 && (
            <section aria-labelledby="gallery-h">
              <h2 id="gallery-h" className="mb-5">Inside this course</h2>
              <ul className="grid gap-5 sm:grid-cols-2">
                {courseGallery(c.slug).map((g) => (
                  <li key={g.file}>
                    <figure>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={g.src} alt={g.alt} width={1280} height={720} loading="lazy" decoding="async" className="aspect-video w-full rounded-xl border border-rule object-cover" />
                      <figcaption className="mt-2 text-sm"><strong className="text-navy">{g.caption}</strong><br /><span className="text-muted">{g.source}</span></figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {category?.slug === "combined-diploma-programs" && related.length > 1 && (
            <section aria-labelledby="compare-h">
              <h2 id="compare-h" className="mb-5">Combined vs separate fees</h2>
              <FeeCompare combo={c} all={related} />
            </section>
          )}

          {related.length > 0 && (
            <section aria-labelledby="related">
              <h2 id="related" className="mb-5">Related courses</h2>
              <CourseRows courses={related} />
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start" aria-label="Course details">
          <ToolsLearned slug={c.slug} />
          {cover && (
            <Image src={cover} alt={c.cover?.alt ?? ""} width={640} height={400} sizes="320px" className="mb-6 h-auto w-full border border-rule" />
          )}
          {shownFacts.length > 0 && (
            <dl className="border-t border-navy">
              {shownFacts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-3 border-b border-rule py-3 text-[0.95rem]">
                  <dt className="font-semibold text-navy">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-4 text-sm text-muted">Last updated {formatDate(c.updatedAt)}</p>
        </aside>
      </div>
    </article>
  );
}
