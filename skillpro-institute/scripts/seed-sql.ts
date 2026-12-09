/** Emits SQL (stdout) equivalent to scripts/seed-supabase.ts, for pasting into the Supabase SQL editor. */
import { SEED_CATEGORIES, SEED_COURSES, SEED_GENERAL_FAQS, SEED_SETTINGS } from "../src/lib/seed";

const batches = new Map<string, Record<string, unknown>[]>();
function emit(table: string, rows: unknown) {
  const list = (Array.isArray(rows) ? rows : [rows]) as Record<string, unknown>[];
  const arr = batches.get(table) ?? [];
  // Drop null/undefined keys (columns default to NULL anyway) to keep the SQL small.
  for (const r of list) arr.push(Object.fromEntries(Object.entries(r).filter(([, v]) => v != null)));
  batches.set(table, arr);
}
function builder(table: string): any {
  const done = { data: [], error: null };
  const b: any = {
    upsert(rows: unknown) { emit(table, rows); return b; },
    insert(rows: unknown) { emit(table, rows); return b; },
    delete() { return b; }, select() { return b; }, eq() { return b; }, in() { return b; }, order() { return b; }, limit() { return b; }, maybeSingle() { return b; },
    then(res: (v: unknown) => unknown) { return Promise.resolve(done).then(res); },
  };
  return b;
}
async function main() {
  const { SupabaseRepo } = await import("../src/lib/data/supabase");
  const repo = new SupabaseRepo() as any;
  repo.db = { from: (t: string) => builder(t) };
  await repo.saveSettings(SEED_SETTINGS, null);
  for (const c of SEED_CATEGORIES) await repo.saveCategory(c);
  for (const c of SEED_COURSES) await repo.saveCourse(c);
  await repo.saveGeneralFaqs(SEED_GENERAL_FAQS);
  const out: string[] = [];
  for (const t of ["site_settings", "course_categories", "courses", "course_modules", "course_topics", "course_faqs", "general_faqs"]) {
    const rows = batches.get(t);
    if (!rows?.length) continue;
    const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    out.push(`insert into public.${t} (${cols.join(",")}) select ${cols.join(",")} from jsonb_populate_recordset(null::public.${t}, $j$${JSON.stringify(rows)}$j$::jsonb);`);
  }
  console.log(out.join("\n"));
}
main();
