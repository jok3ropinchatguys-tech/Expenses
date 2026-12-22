import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PATHS } from "@/lib/paths";
import { LevelDots } from "./LevelDots";
import { CourseArt } from "./CourseArt";
import type { PublicCourse } from "@/lib/types";

/** Learning paths as level cards: Level N, duration, link. Only courses that exist and are published are shown. */
export function PathCards({ courses, compact = false }: { courses: Pick<PublicCourse, "slug" | "title" | "duration">[]; compact?: boolean }) {
  const by = new Map(courses.map((c) => [c.slug, c]));
  const paths = PATHS.map((p) => ({ ...p, items: p.slugs.map((s) => by.get(s)).filter((c): c is NonNullable<typeof c> => Boolean(c)) })).filter((p) => p.items.length > 0);
  return (
    <div className="space-y-10">
      {paths.map((p) => (
        <section key={p.id} aria-labelledby={`${p.id}-h`}>
          <h3 id={`${p.id}-h`} className="text-2xl">{p.title}</h3>
          {!compact && <p className="mt-1 max-w-[60ch] text-muted">{p.subtitle}</p>}
          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.items.map((c, i) => (
              <li key={c.slug}>
                <Link href={`/courses/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-rule bg-white text-ink no-underline">
                  <CourseArt slug={c.slug} logos={false} className="transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="flex flex-1 flex-col p-4">
                    <span className="flex items-center justify-between text-sm">
                      <span className="font-display font-bold uppercase tracking-[0.1em] text-brand">Level {i + 1}</span>
                      <LevelDots level={i + 1} total={p.items.length} />
                    </span>
                    <span className="mt-2 font-display text-lg font-bold text-navy">{c.title}</span>
                    {c.duration && <span className="mt-1 text-sm text-muted">{c.duration}</span>}
                    <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand">View course <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1" /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
