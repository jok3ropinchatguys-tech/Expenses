import { redirect } from "next/navigation";
import { createAuthClient } from "@/lib/auth/supabase-clients";
import { hasSupabase } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose a new password" };

async function updatePassword(fd: FormData) {
  "use server";
  const password = String(fd.get("password") ?? "");
  if (password.length < 12 || password !== String(fd.get("confirm") ?? "")) redirect("/admin/reset-password?error=1");
  const supabase = await createAuthClient();
  const { error } = await supabase.auth.updateUser({ password });
  redirect(error ? "/admin/reset-password?error=1" : "/admin");
}

export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!hasSupabase()) redirect("/admin/login");
  const { data } = await (await createAuthClient()).auth.getUser();
  if (!data.user) redirect("/admin/login");
  return (
    <div className="mx-auto grid min-h-screen max-w-md content-center px-5 py-12">
      <div className="border border-navy bg-white p-7">
        <h1 className="!text-3xl">Choose a new password</h1>
        {error && <p role="alert" className="mt-4 font-semibold text-danger">Passwords must match and be at least 12 characters.</p>}
        <form action={updatePassword} className="mt-6 space-y-5">
          <div><label htmlFor="password" className="label">New password</label><input id="password" name="password" type="password" minLength={12} required autoComplete="new-password" className="field" /></div>
          <div><label htmlFor="confirm" className="label">Confirm password</label><input id="confirm" name="confirm" type="password" minLength={12} required autoComplete="new-password" className="field" /></div>
          <button className="btn btn-primary w-full" type="submit">Update password</button>
        </form>
      </div>
    </div>
  );
}
