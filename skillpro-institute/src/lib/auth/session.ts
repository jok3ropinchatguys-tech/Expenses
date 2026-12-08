import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { backend, hasSupabase, supabaseServiceKey, supabaseUrl } from "../env";
import { createAuthClient } from "./supabase-clients";
import { clientIp, rateLimit } from "../ratelimit";
import type { AdminUser, Role } from "../types";

const LOCAL_COOKIE = "sp_local_admin";
const LOCAL_TTL_MS = 1000 * 60 * 60 * 8;

function localSecret() {
  return process.env.LOCAL_ADMIN_SECRET || "dev-only-secret-change-me";
}
const localEmail = () => process.env.LOCAL_ADMIN_EMAIL || "admin@skillpro.local";
const localPassword = () => process.env.LOCAL_ADMIN_PASSWORD || "skillpro-dev-123";

function sign(payload: string) {
  return createHmac("sha256", localSecret()).update(payload).digest("hex");
}
function safeEq(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function makeLocalToken(email: string, now = Date.now()) {
  const payload = `${email}|${now + LOCAL_TTL_MS}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
}
export function verifyLocalToken(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const [b64, mac] = token.split(".");
  if (!b64 || !mac) return null;
  const payload = Buffer.from(b64, "base64url").toString();
  if (!safeEq(sign(payload), mac)) return null;
  const [email, exp] = payload.split("|");
  return Number(exp) > now ? email : null;
}

async function profileFor(userId: string): Promise<Role | null> {
  const db = createClient(supabaseUrl(), supabaseServiceKey(), { auth: { persistSession: false } });
  const { data } = await db.from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role === "owner" || data?.role === "editor" ? data.role : null;
}

/** Validates the session on the server every time. Returns null when not an authorised admin. */
export async function getAdminUser(): Promise<AdminUser | null> {
  const b = backend();
  if (b === "supabase") {
    const supabase = await createAuthClient();
    const { data } = await supabase.auth.getUser(); // verifies the JWT with Supabase Auth
    const user = data.user;
    if (!user) return null;
    const role = await profileFor(user.id);
    return role ? { id: user.id, email: user.email ?? "", role } : null;
  }
  if (b === "local") {
    const email = verifyLocalToken((await cookies()).get(LOCAL_COOKIE)?.value);
    return email ? { id: "local-dev", email, role: "owner" } : null;
  }
  return null;
}

export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireOwner(): Promise<AdminUser> {
  const user = await requireAdmin();
  if (user.role !== "owner") redirect("/admin?denied=owner");
  return user;
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function signIn(email: string, password: string): Promise<LoginResult> {
  const h = await headers();
  const ip = clientIp(h);
  if (!rateLimit(`login:${ip}`, 8, 10 * 60_000) || !rateLimit(`login-email:${email.toLowerCase()}`, 8, 10 * 60_000)) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes and try again." };
  }
  const generic: LoginResult = { ok: false, error: "Incorrect email or password." };
  const b = backend();
  if (b === "supabase") {
    const supabase = await createAuthClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return generic;
    const role = await profileFor(data.user.id);
    if (!role) {
      await supabase.auth.signOut();
      return { ok: false, error: "This account does not have admin access." };
    }
    return { ok: true };
  }
  if (b === "local") {
    if (safeEq(email.toLowerCase(), localEmail().toLowerCase()) && safeEq(password, localPassword())) {
      (await cookies()).set(LOCAL_COOKIE, makeLocalToken(email), {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        path: "/",
        maxAge: LOCAL_TTL_MS / 1000,
      });
      return { ok: true };
    }
    return generic;
  }
  return { ok: false, error: "Admin sign-in is unavailable until a database is connected." };
}

export async function signOut() {
  if (hasSupabase()) {
    const supabase = await createAuthClient();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(LOCAL_COOKIE);
}

export const localDevCredentials = () =>
  backend() === "local" ? { email: localEmail(), password: localPassword() } : null;
