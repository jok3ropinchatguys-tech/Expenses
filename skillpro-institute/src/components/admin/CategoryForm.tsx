"use client";

import { useActionState } from "react";
import { saveCategory, type CategoryState } from "@/app/admin/_actions/categories";
import type { Category } from "@/lib/types";
import { Field, SettingsMessage, describe } from "./fields";
import { slugify } from "@/lib/format";
import { useState } from "react";

export function CategoryForm({ category, nextOrder }: { category?: Category; nextOrder: number }) {
  const [state, action, pending] = useActionState(saveCategory, {} as CategoryState);
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [touched, setTouched] = useState(Boolean(category));
  const k = category?.id ?? "new";
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {category && <input type="hidden" name="id" value={category.id} />}
      <SettingsMessage ok={state.ok} message={state.message} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`name-${k}`} label="Name" error={e.name}>
          <input id={`name-${k}`} name="name" className="field" value={name} onChange={(ev) => { setName(ev.target.value); if (!touched) setSlug(slugify(ev.target.value)); }} {...describe(`name-${k}`, e.name)} />
        </Field>
        <Field id={`slug-${k}`} label="Slug" error={e.slug} hint={`/categories/${slug || "…"}`}>
          <input id={`slug-${k}`} name="slug" className="field num" value={slug} onChange={(ev) => { setSlug(ev.target.value); setTouched(true); }} {...describe(`slug-${k}`, e.slug, "h")} />
        </Field>
      </div>
      <Field id={`desc-${k}`} label="Description" optional error={e.description}>
        <textarea id={`desc-${k}`} name="description" rows={2} className="field" defaultValue={category?.description} />
      </Field>
      <Field id={`order-${k}`} label="Display order" hint="Lower numbers appear first.">
        <input id={`order-${k}`} name="displayOrder" type="number" min={0} className="field num max-w-32" defaultValue={category?.displayOrder ?? nextOrder} />
      </Field>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>{pending ? "Saving…" : category ? "Save category" : "Add category"}</button>
    </form>
  );
}
