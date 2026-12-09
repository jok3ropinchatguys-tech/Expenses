import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import { Wordmark } from "./Wordmark";
import { MobileNav } from "./MobileNav";

const LINKS = [
  { href: "/courses", label: "Courses" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  return (
    <header className="relative z-30 border-b border-rule bg-white">
      {process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1" && (
        <p role="note" className="bg-[#fff4c2] px-5 py-2 text-center text-sm font-semibold text-navy">Static design preview — the enquiry form and admin panel are disabled here.</p>
      )}
      {settings.announcement.show && settings.announcement.text && (
        <p className="bg-navy px-5 py-2 text-center text-sm font-semibold text-white">{settings.announcement.text}</p>
      )}
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
        <Wordmark settings={settings} />
        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="font-display text-[0.95rem] font-bold text-navy no-underline hover:text-brand">
              {l.label}
            </Link>
          ))}
          <Link href="/contact" className="btn btn-primary btn-sm">
            Enquire now
          </Link>
        </nav>
        <MobileNav links={LINKS} />
      </div>
    </header>
  );
}
