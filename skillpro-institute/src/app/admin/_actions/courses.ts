"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { courseFormSchema, fieldErrors } from "@/lib/schemas";
import { newId } from "@/lib/format";
import { storeUpload } from "@/lib/admin/uploads";
import { audit } from "@/lib/admin/audit";
import type { Course, CourseStatus, MediaRef } from "@/lib/types";

export interface CourseFormState {
  errors?: Record<string, string>;
  message?: string;
}

const refresh = () => revalidatePath("/", "layout");
const actorId = (id: string) => (id === "local-dev" ? null : id);

function file(fd: FormData, name: string): File | null {
  const f = fd.get(name);
  return f instanceof File && f.size > 0 ? f : null;
}

export async function saveCourse(_prev: CourseFormState, fd: FormData): Promise<CourseFormState> {
  const user = await requireAdmin();
  const repo = getRepo();
  const intent = String(fd.get("intent") ?? "save");

  const raw: Record<string, unknown> = Object.fromEntries(fd.entries());
  raw.relatedIds = fd.getAll("relatedIds").map(String);
  if (intent === "publish") raw.status = "published";
  if (intent === "unpublish") raw.status = "draft";

  const parsed = courseFormSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields. Nothing was saved." };
  const d = parsed.data;

  const all = await repo.listCourses();
  const existing = d.id ? all.find((c) => c.id === d.id) : undefined;
  if (d.id && !existing) return { message: "That course no longer exists." };

  // Slug uniqueness, including slugs that older URLs redirect from.
  const clash = all.find((c) => c.id !== existing?.id && (c.slug === d.slug || c.previousSlugs.includes(d.slug)));
  if (clash) return { errors: { slug: `This slug is already used by “${clash.title}”.` }, message: "Choose a different slug." };

  const id = existing?.id ?? newId();
  const errors: Record<string, string> = {};

  const handle = async (field: string, folder: string, allow: ("image" | "pdf")[], alt?: string, caption?: string): Promise<MediaRef | undefined | "keep"> => {
    const f = file(fd, field);
    if (!f) return "keep";
    const res = await storeUpload(f, { folder: `courses/${id}`, allow, alt, caption, courseId: id, actorId: actorId(user.id) });
    if (!res.ok) {
      errors[field] = res.error;
      return "keep";
    }
    return { path: res.asset.path, alt, caption };
  };

  const cover = await handle("cover", "cover", ["image"], d.coverAlt, d.coverCaption);
  const info = await handle("infographic", "infographic", ["image"], d.infographicAlt, d.infographicCaption);
  const pdf = await handle("syllabusPdf", "syllabus", ["pdf"]);
  const og = await handle("ogImage", "social", ["image"], d.seoTitle ?? d.title);
  if (Object.keys(errors).length) return { errors, message: "A file could not be uploaded. Nothing else was saved." };

  const old = existing;
  const removed: string[] = [];
  const resolve = (next: MediaRef | undefined | "keep", prev: MediaRef | undefined, removeFlag: boolean, alt?: string, caption?: string): MediaRef | undefined => {
    if (next !== "keep" && next) {
      if (prev?.path) removed.push(prev.path);
      return next;
    }
    if (removeFlag) {
      if (prev?.path) removed.push(prev.path);
      return undefined;
    }
    return prev ? { ...prev, alt, caption } : undefined;
  };
  const coverRef = resolve(cover, old?.cover, fd.get("removeCover") === "on", d.coverAlt, d.coverCaption);
  const infoRef = resolve(info, old?.infographic, fd.get("removeInfographic") === "on", d.infographicAlt, d.infographicCaption);
  const pdfRef = resolve(pdf, old?.syllabusPdf, fd.get("removePdf") === "on");
  const ogRef = resolve(og, old?.seo.ogImage, fd.get("removeOgImage") === "on", d.seoTitle ?? d.title);

  if (coverRef && !coverRef.alt) errors.coverAlt = "Describe the image for people using screen readers.";
  if (infoRef && !infoRef.alt) errors.infographicAlt = "Alt text is required for the infographic.";
  if (Object.keys(errors).length) return { errors, message: "Please fix the highlighted fields. Nothing was saved." };

  // Renaming a live course keeps the old URL working through a redirect.
  const previousSlugs = new Set(old?.previousSlugs ?? []);
  const wasPublic = old && (old.status === "published" || old.status === "unavailable");
  if (old && old.slug !== d.slug && wasPublic) previousSlugs.add(old.slug);
  previousSlugs.delete(d.slug);

  const now = new Date().toISOString();
  const priceChanged = old ? old.price !== d.price || old.priceMode !== d.priceMode : true;
  const course: Course = {
    id,
    slug: d.slug,
    previousSlugs: [...previousSlugs],
    title: d.title,
    summary: d.summary,
    description: d.description ?? "",
    categoryId: d.categoryId,
    status: d.status as CourseStatus,
    featured: d.featured,
    displayOrder: d.displayOrder,
    cover: coverRef,
    trainerName: d.trainerName,
    trainerBio: d.trainerBio,
    level: d.level,
    duration: d.duration,
    deliveryMode: d.deliveryMode,
    languages: d.languages,
    eligibility: d.eligibility,
    audience: d.audience,
    outcomes: d.outcomes,
    tools: d.tools,
    certificateInfo: d.certificateInfo,
    faqs: d.faqs,
    relatedIds: d.relatedIds.filter((r) => r !== id),
    priceMode: d.priceMode,
    price: d.price,
    originalPrice: d.originalPrice,
    currency: d.currency.toUpperCase(),
    paymentInfo: d.paymentInfo,
    offerStart: d.offerStart,
    offerEnd: d.offerEnd,
    priceNote: d.priceNote,
    priceReviewedAt: d.priceReviewedAt ?? (priceChanged ? now.slice(0, 10) : (old?.priceReviewedAt ?? null)),
    modules: d.modules,
    infographic: infoRef,
    syllabusPdf: pdfRef,
    seo: { title: d.seoTitle, description: d.seoDescription, canonicalUrl: d.canonicalUrl, ogImage: ogRef, focusTopic: d.focusTopic, noindex: d.noindex },
    createdAt: old?.createdAt ?? now,
    updatedAt: now,
    updatedBy: actorId(user.id),
  };

  try {
    await repo.saveCourse(course);
  } catch (e) {
    console.error("course save failed:", e instanceof Error ? e.message : "unknown");
    return { message: "The course could not be saved. Please try again." };
  }
  for (const p of removed) await repo.deleteFile(p).catch(() => undefined);

  const changes: string[] = [];
  if (!old) changes.push("created");
  else {
    if (old.price !== course.price) changes.push(`price ${old.price ?? "none"} → ${course.price ?? "none"}`);
    if (old.priceMode !== course.priceMode) changes.push(`fee mode ${old.priceMode} → ${course.priceMode}`);
    if (old.status !== course.status) changes.push(`status ${old.status} → ${course.status}`);
    if (old.slug !== course.slug) changes.push(`slug ${old.slug} → ${course.slug}`);
    if (!changes.length) changes.push("details updated");
  }
  await audit(user, old ? "course.update" : "course.create", "course", id, `${course.title}: ${changes.join("; ")}`);

  refresh();
  redirect(`/admin/courses/${id}?saved=1`);
}

export async function setCourseStatus(fd: FormData) {
  const user = await requireAdmin();
  const id = String(fd.get("id"));
  const status = String(fd.get("status")) as CourseStatus;
  if (!["draft", "published", "unavailable", "archived"].includes(status)) return;
  const repo = getRepo();
  const c = (await repo.listCourses()).find((x) => x.id === id);
  if (!c) return;
  await repo.saveCourse({ ...c, status, updatedAt: new Date().toISOString(), updatedBy: actorId(user.id) });
  await audit(user, "course.status", "course", id, `${c.title}: ${c.status} → ${status}`);
  refresh();
}

export async function duplicateCourse(fd: FormData) {
  const user = await requireAdmin();
  const repo = getRepo();
  const all = await repo.listCourses();
  const c = all.find((x) => x.id === String(fd.get("id")));
  if (!c) return;
  let slug = `${c.slug}-copy`;
  for (let i = 2; all.some((x) => x.slug === slug || x.previousSlugs.includes(slug)); i++) slug = `${c.slug}-copy-${i}`;
  const now = new Date().toISOString();
  const copy: Course = {
    ...structuredClone(c),
    id: newId(),
    slug,
    previousSlugs: [],
    title: `${c.title} (copy)`,
    status: "draft",
    featured: false,
    modules: c.modules.map((m) => ({ ...m, id: newId() })),
    faqs: c.faqs.map((f) => ({ ...f, id: newId() })),
    createdAt: now,
    updatedAt: now,
    updatedBy: actorId(user.id),
  };
  await repo.saveCourse(copy);
  await audit(user, "course.duplicate", "course", copy.id, `Duplicated ${c.title}`);
  refresh();
  redirect(`/admin/courses/${copy.id}`);
}

export async function deleteCourse(fd: FormData) {
  const user = await requireAdmin();
  const repo = getRepo();
  const c = (await repo.listCourses()).find((x) => x.id === String(fd.get("id")));
  if (!c) return;
  await repo.deleteCourse(c.id);
  for (const ref of [c.cover, c.infographic, c.syllabusPdf, c.seo.ogImage]) if (ref?.path) await repo.deleteFile(ref.path).catch(() => undefined);
  await audit(user, "course.delete", "course", c.id, `Deleted ${c.title}`);
  refresh();
}

export async function moveCourse(fd: FormData) {
  const user = await requireAdmin();
  const repo = getRepo();
  const dir = String(fd.get("dir")) === "up" ? -1 : 1;
  const list = (await repo.listCourses()).sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
  const i = list.findIndex((c) => c.id === String(fd.get("id")));
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  for (let k = 0; k < list.length; k++) {
    if (list[k].displayOrder !== k + 1) await repo.saveCourse({ ...list[k], displayOrder: k + 1 });
  }
  await audit(user, "course.reorder", "course", String(fd.get("id")), "Changed display order");
  refresh();
}
