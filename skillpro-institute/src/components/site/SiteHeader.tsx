import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import { Wordmark } from "./Wordmark";
import { MobileNav } from "./MobileNav";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/course-finder", label: "Course finder" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/dashboard", label: "My dashboard" },
];

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  return (
    <header className="relative z-30 bg-navy">
      {process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1" && (
        <p role="note" className="bg-highlight px-5 py-2 text-center text-sm font-semibold text-navy">Static design preview — the enquiry form and admin panel are disabled here.</p>
      )}
      {settings.announcement.show && settings.announcement.text && (
        <p className="bg-brand px-5 py-2 text-center text-sm font-semibold text-[#111827]">{settings.announcement.text}</p>
      )}
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
        <Wordmark settings={settings} light />
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="font-display text-[0.95rem] font-bold !text-white no-underline hover:!text-gold">
              {l.label}
            </Link>
          ))}
        </nav>
        <MobileNav links={LINKS} />
      </div>
    </header>
  );
}
