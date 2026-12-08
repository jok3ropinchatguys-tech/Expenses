"use server";

import { revalidatePath } from "next/cache";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { categorySchema, fieldErrors } from "@/lib/schemas";
import { newId } from "@/lib/format";
import { audit } from "@/lib/admin/audit";

export interface CategoryState {
  ok?: boolean;
  errors?: Record<string, string>;
  message?: string;
}

const refresh = () => revalidatePath("/", "layout");

export async function saveCategory(_p: CategoryState, fd: FormData): Promise<CategoryState> {
  const user = await requireAdmin();
  const parsed = categorySchema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields." };
  const d = parsed.data;
  const repo = getRepo();
  const all = await repo.listCategories();
  if (all.some((c) => c.id !== d.id && c.slug === d.slug)) return { errors: { slug: "Another category already uses this slug." } };
  const existing = all.find((c) => c.id === d.id);
  const cat = { id: existing?.id ?? newId(), slug: d.slug, name: d.name, description: d.description ?? "", displayOrder: d.displayOrder, archived: existing?.archived ?? false, image: existing?.image };
  await repo.saveCategory(cat);
  await audit(user, existing ? "category.update" : "category.create", "category", cat.id, cat.name);
  refresh();
  return { ok: true, message: existing ? "Category saved." : "Category added." };
}

async function activeCourseCount(id: string) {
  return (await getRepo().listCourses()).filter((c) => c.categoryId === id && c.status !== "archived").length;
}

export async function toggleArchiveCategory(fd: FormData) {
  const user = await requireAdmin();
  const repo = getRepo();
  const cat = (await repo.listCategories()).find((c) => c.id === String(fd.get("id")));
  if (!cat) return;
  if (!cat.archived && (await activeCourseCount(cat.id)) > 0) return; // guarded in the UI too
  await repo.saveCategory({ ...cat, archived: !cat.archived });
  await audit(user, "category.archive", "category", cat.id, `${cat.name}: ${cat.archived ? "restored" : "archived"}`);
  refresh();
}

export async function deleteCategory(fd: FormData) {
  const user = await requireAdmin();
  const repo = getRepo();
  const cat = (await repo.listCategories()).find((c) => c.id === String(fd.get("id")));
  if (!cat) return;
  const used = (await repo.listCourses()).some((c) => c.categoryId === cat.id);
  if (used) return; // never delete a category that still has courses; reassign them first
  await repo.deleteCategory(cat.id);
  await audit(user, "category.delete", "category", cat.id, cat.name);
  refresh();
}

export async function moveCategory(fd: FormData) {
  await requireAdmin();
  const repo = getRepo();
  const dir = String(fd.get("dir")) === "up" ? -1 : 1;
  const list = (await repo.listCategories()).sort((a, b) => a.displayOrder - b.displayOrder);
  const i = list.findIndex((c) => c.id === String(fd.get("id")));
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  for (let k = 0; k < list.length; k++) if (list[k].displayOrder !== k + 1) await repo.saveCategory({ ...list[k], displayOrder: k + 1 });
  refresh();
}
