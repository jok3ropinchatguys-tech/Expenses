/** Central place for deciding which backend is active. Server-side only values stay on the server. */
export const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = () =>
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const supabaseServiceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export function hasSupabase(): boolean {
  return Boolean(supabaseUrl() && supabaseAnonKey() && supabaseServiceKey());
}

/** Local JSON store + local admin login: development only, never in production. */
export function isLocalDev(): boolean {
  return !hasSupabase() && process.env.NODE_ENV !== "production";
}

export type Backend = "supabase" | "local" | "readonly-seed";
export function backend(): Backend {
  if (hasSupabase()) return "supabase";
  return isLocalDev() ? "local" : "readonly-seed";
}

export function siteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
