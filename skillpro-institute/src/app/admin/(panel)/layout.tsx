import Link from "next/link";
import { BookOpen, ExternalLink, HelpCircle, Inbox, LayoutDashboard, LogOut, Settings, Tags } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { logoutAction } from "../_actions/settings";
import { backend } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const nav = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/admin/categories", label: "Categories", icon: Tags },
    { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
    { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
    ...(user.role === "owner" ? [{ href: "/admin/site-settings", label: "Site settings", icon: Settings }] : []),
  ];
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-navy bg-navy text-white lg:min-h-screen lg:border-b-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 lg:block">
          <p className="font-display text-lg font-extrabold">Skill Pro <span className="font-medium text-white/70">Admin</span></p>
          <p className="truncate text-xs text-white/70 lg:mt-1">{user.email} · {user.role}</p>
        </div>
        <nav aria-label="Admin" className="flex flex-wrap gap-1 px-3 pb-3 lg:block lg:space-y-1 lg:pb-0">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 font-display text-sm font-bold !text-white no-underline hover:bg-white/10">
              <n.icon size={17} aria-hidden="true" /> {n.label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 font-display text-sm font-bold !text-white/80 no-underline hover:bg-white/10">
            <ExternalLink size={17} aria-hidden="true" /> View website
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-2.5 rounded-sm px-3 py-2.5 text-left font-display text-sm font-bold text-white/80 hover:bg-white/10">
              <LogOut size={17} aria-hidden="true" /> Sign out
            </button>
          </form>
        </nav>
      </aside>
      <div className="min-w-0 px-5 py-8 sm:px-8">
        {backend() === "local" && (
          <p role="status" className="mb-6 border-l-4 border-navy bg-white px-4 py-2 text-sm">
            <strong>Local development store.</strong> Changes are saved to <code>.data/store.json</code>. Connect Supabase to use a real database.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
