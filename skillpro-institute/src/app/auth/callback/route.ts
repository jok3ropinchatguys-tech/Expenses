import { NextResponse, type NextRequest } from "next/server";
import { createAuthClient } from "@/lib/auth/supabase-clients";

/** Exchanges the emailed one-time code for a session, then redirects to a same-site path only. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/admin";
  const safeNext = next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin"; // no open redirects
  if (code) {
    const supabase = await createAuthClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
  }
  return NextResponse.redirect(`${origin}/admin/login`);
}
