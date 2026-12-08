import { headers } from "next/headers";
import { createAuthClient } from "@/lib/auth/supabase-clients";
import { hasSupabase, siteOrigin } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reset password" };

async function requestReset(fd: FormData) {
  "use server";
  const email = String(fd.get("email") ?? "").trim();
  const ip = clientIp(await headers());
  if (!email || !hasSupabase() || !rateLimit(`reset:${ip}`, 5, 15 * 60_000)) return;
  const supabase = await createAuthClient();
  // The response is identical whether or not the account exists.
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteOrigin()}/auth/callback?next=/admin/reset-password` });
}

export default async function ForgotPassword({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  await searchParams;
  return (
    <div className="mx-auto grid min-h-screen max-w-md content-center px-5 py-12">
      <div className="border border-navy bg-white p-7">
        <h1 className="!text-3xl">Reset your password</h1>
        {!hasSupabase() ? (
          <p className="mt-5">Password reset needs Supabase Auth, which is not connected in this environment.</p>
        ) : (
          <form action={requestReset} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="label">Admin email</label>
              <input id="email" name="email" type="email" required className="field" autoComplete="email" />
              <p className="hint">If this email belongs to an admin account, a reset link will be sent to it.</p>
            </div>
            <button className="btn btn-primary w-full" type="submit">Send reset link</button>
          </form>
        )}
        <p className="mt-6 text-sm"><Link href="/admin/login">Back to sign-in</Link></p>
      </div>
    </div>
  );
}
