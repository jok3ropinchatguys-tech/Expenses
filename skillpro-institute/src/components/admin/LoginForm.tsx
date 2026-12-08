"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/admin/_actions/settings";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {} as { error?: string });
  return (
    <form action={action} className="space-y-5">
      {state.error && <p role="alert" className="border-l-4 border-danger bg-[#fdf1f0] px-4 py-3 font-semibold text-danger">{state.error}</p>}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p className="text-sm"><Link href="/admin/forgot-password">Forgot your password?</Link></p>
    </form>
  );
}
