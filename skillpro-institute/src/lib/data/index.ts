import "server-only";
import { cache } from "react";
import { backend } from "../env";
import { LocalRepo } from "./local";
import { SupabaseRepo } from "./supabase";
import type { Repo } from "./repo";
import { toPublicCourse } from "../publicize";
import type { Category, PublicCourse } from "../types";

let instance: Repo | undefined;
export function getRepo(): Repo {
  if (!instance) {
    const b = backend();
    instance = b === "supabase" ? new SupabaseRepo() : new LocalRepo(b === "readonly-seed");
  }
  return instance;
}

export const getSettings = cache(() => getRepo().getSettings());

const allCourses = cache(() => getRepo().listCourses());
const allCategories = cache(() => getRepo().listCategories());

/** Published (and "unavailable") courses only, already stripped of private data. */
export const getPublicCourses = cache(async (): Promise<PublicCourse[]> => {
  const now = new Date();
  return (await allCourses())
    .map((c) => toPublicCourse(c, now))
    .filter((c): c is PublicCourse => c !== null)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
});

export type SlugLookup =
  | { kind: "found"; course: PublicCourse }
  | { kind: "redirect"; slug: string }
  | { kind: "missing" };

export async function lookupCourseSlug(slug: string): Promise<SlugLookup> {
  const courses = await getPublicCourses();
  const hit = courses.find((c) => c.slug === slug);
  if (hit) return { kind: "found", course: hit };
  const raw = await allCourses();
  const moved = raw.find((c) => c.previousSlugs.includes(slug) && (c.status === "published" || c.status === "unavailable"));
  return moved ? { kind: "redirect", slug: moved.slug } : { kind: "missing" };
}

/** Active categories that contain at least one public course; empty categories stay hidden. */
export const getPublicCategories = cache(async (): Promise<(Category & { courses: PublicCourse[] })[]> => {
  const [cats, courses] = await Promise.all([allCategories(), getPublicCourses()]);
  return cats
    .filter((c) => !c.archived)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((c) => ({ ...c, courses: courses.filter((x) => x.categoryId === c.id) }))
    .filter((c) => c.courses.length > 0);
});

export const getPublicFaqs = cache(async () => (await getRepo().listGeneralFaqs()).filter((f) => f.published));

export function mediaUrl(path: string | undefined | null): string | undefined {
  return path ? getRepo().mediaUrl(path) : undefined;
}
