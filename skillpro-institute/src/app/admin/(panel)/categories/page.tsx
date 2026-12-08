import { ArrowDown, ArrowUp } from "lucide-react";
import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteCategory, moveCategory, toggleArchiveCategory } from "../../_actions/categories";

export const metadata = { title: "Categories" };

export default async function CategoriesAdmin() {
  await requireAdmin();
  const repo = getRepo();
  const [cats, courses] = await Promise.all([repo.listCategories(), repo.listCourses()]);
  const sorted = [...cats].sort((a, b) => a.displayOrder - b.displayOrder);
  return (
    <div className="max-w-4xl">
      <h1 className="!text-3xl">Categories</h1>
      <p className="mt-2 text-muted">Categories group courses on the website. Empty categories are hidden from visitors. A category that still has courses cannot be archived or deleted until those courses are moved.</p>
      <ul className="mt-6 space-y-3">
        {sorted.map((c, i) => {
          const total = courses.filter((x) => x.categoryId === c.id).length;
          const active = courses.filter((x) => x.categoryId === c.id && x.status !== "archived").length;
          return (
            <li key={c.id} className="border border-rule bg-white">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
                  <span><span className="font-display text-lg font-bold text-navy">{c.name}</span>{c.archived && <span className="ml-2 border border-navy px-1.5 text-xs font-bold">Archived</span>} <span className="text-sm text-muted">· {total} course{total === 1 ? "" : "s"}</span></span>
                  <span className="text-sm font-semibold text-brand">Edit</span>
                </summary>
                <div className="border-t border-rule p-4">
                  <CategoryForm category={c} nextOrder={i + 1} />
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-rule pt-4">
                    <form action={moveCategory}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="up" /><button className="btn btn-secondary btn-sm" aria-label={`Move ${c.name} up`}><ArrowUp size={14} aria-hidden="true" /></button></form>
                    <form action={moveCategory}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="down" /><button className="btn btn-secondary btn-sm" aria-label={`Move ${c.name} down`}><ArrowDown size={14} aria-hidden="true" /></button></form>
                    {c.archived || active === 0 ? (
                      <form action={toggleArchiveCategory}><input type="hidden" name="id" value={c.id} /><button className="btn btn-secondary btn-sm" type="submit">{c.archived ? "Restore" : "Archive"}</button></form>
                    ) : (
                      <span className="self-center text-sm text-muted">Reassign its {active} active course{active === 1 ? "" : "s"} to archive.</span>
                    )}
                    {total === 0 && <ConfirmButton action={deleteCategory} fields={{ id: c.id }} label="Delete" title={`Delete “${c.name}”?`} message="This category has no courses and will be removed permanently." />}
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <section className="mt-10 border border-navy bg-white p-5" aria-labelledby="add-cat">
        <h2 id="add-cat" className="!text-xl">Add category</h2>
        <div className="mt-4"><CategoryForm nextOrder={sorted.length + 1} /></div>
      </section>
    </div>
  );
}
