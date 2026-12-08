/**
 * Loads the starter content (src/lib/seed.ts) into Supabase using the service-role key.
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed:supabase
 * Idempotent: re-running overwrites those seed rows by id. Review the content first.
 */
import { createClient } from "@supabase/supabase-js";
import { SEED_CATEGORIES, SEED_COURSES, SEED_GENERAL_FAQS, SEED_SETTINGS } from "../src/lib/seed";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  // Reuse the app's own mapping by loading the repo class with env already set.
  const { SupabaseRepo } = await import("../src/lib/data/supabase");
  const repo = new SupabaseRepo();
  await repo.saveSettings(SEED_SETTINGS, null);
  for (const c of SEED_CATEGORIES) await repo.saveCategory(c);
  for (const c of SEED_COURSES) await repo.saveCourse(c);
  await repo.saveGeneralFaqs(SEED_GENERAL_FAQS);
  const { count } = await db.from("courses").select("*", { count: "exact", head: true });
  console.log(`Seeded. Courses in database: ${count}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
