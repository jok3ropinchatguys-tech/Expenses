import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PublicCourse } from "@/lib/types";
import { FeeInline } from "@/components/ui";
import { CourseArt } from "@/components/site/CourseArt";

/** Ledger-style list: course · duration · fee, ruled lines instead of cards. */
export function CourseRows({ courses, showSummary = false }: { courses: PublicCourse[]; showSummary?: boolean }) {
  return (
    <ul className="border-t border-rule">
      {courses.map((c) => (
        <li key={c.id}>
          <Link href={`/courses/${c.slug}`} className="group ledger-row !grid px-1 text-ink no-underline transition-colors hover:bg-surface">
            <span className="flex items-center gap-4">
              <CourseArt slug={c.slug} logos={false} className="hidden w-28 shrink-0 rounded-md border border-rule sm:block" />
              <span>
              <span className="flex items-center gap-2 font-display text-lg font-bold text-navy group-hover:text-brand">
                {c.title}
                <ArrowUpRight size={16} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
              </span>
              <span className="block text-sm text-muted">
                {[c.duration, c.status === "unavailable" ? "Currently unavailable" : null].filter(Boolean).join(" · ")}
              </span>
              {showSummary && <span className="mt-1 block max-w-[60ch] text-[0.95rem]">{c.summary}</span>}
              </span>
            </span>
            <span className="text-right">
              <FeeInline fee={c.fee} course={{ slug: c.slug, title: c.title }} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
