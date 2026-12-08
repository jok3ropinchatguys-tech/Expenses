import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminUser, localDevCredentials } from "@/lib/auth/session";
import { backend } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getAdminUser()) redirect("/admin");
  const dev = localDevCredentials();
  const b = backend();
  return (
    <div className="mx-auto grid min-h-screen max-w-md content-center px-5 py-12">
      <div className="border border-navy bg-white p-7">
        <p className="folio">Staff only</p>
        <h1 className="!text-3xl">Admin sign-in</h1>
        {b === "readonly-seed" ? (
          <p role="status" className="mt-5 border-l-4 border-navy bg-surface px-4 py-3">
            Admin sign-in is unavailable because no database is connected yet. Set the Supabase environment variables (see the README), then redeploy.
          </p>
        ) : (
          <div className="mt-6"><LoginForm /></div>
        )}
        {dev && (
          <p className="mt-6 border-t border-rule pt-4 text-sm text-muted">
            <strong className="text-navy">Local development mode</strong> (no Supabase connected). Sign in with <code>{dev.email}</code> / <code>{dev.password}</code>. This shortcut never works in production.
          </p>
        )}
      </div>
    </div>
  );
}
