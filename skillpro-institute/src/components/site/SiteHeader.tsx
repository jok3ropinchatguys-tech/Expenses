import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { telHref, waLink } from "@/lib/format";
import { Wordmark } from "./Wordmark";
import { MobileNav } from "./MobileNav";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/learning-paths", label: "Paths" },
  { href: "/batches", label: "Batches" },
  { href: "/course-finder", label: "Course finder" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/dashboard", label: "My dashboard" },
];

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const address = [settings.addressLine, settings.city].filter(Boolean).join(", ");
  return (
    <header className="relative z-30 bg-navy">
      {process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1" && (
        <p role="note" className="bg-highlight px-5 py-2 text-center text-sm font-semibold text-navy">Static design preview — the enquiry form and admin panel are disabled here.</p>
      )}
      {settings.announcement.show && settings.announcement.text && (
        <p className="bg-brand px-5 py-2 text-center text-sm font-semibold text-[#111827]">{settings.announcement.text}</p>
      )}
      <div className="hidden border-b border-white/15 bg-navy text-[0.8rem] text-white/90 lg:block">
        <div className="wrap flex h-10 items-center justify-between gap-6">
          <p className="flex items-center gap-6 whitespace-nowrap">
            {address && <span className="hidden items-center gap-2 2xl:flex"><MapPin size={14} aria-hidden="true" />{address}</span>}
            {settings.phone && <a href={telHref(settings.phone)} className="num flex items-center gap-2 !text-white/90 no-underline hover:underline"><Phone size={14} aria-hidden="true" />{settings.phone}</a>}
            {settings.whatsapp && <a href={waLink(settings.whatsapp, `Hello ${settings.shortName}, I would like to know more about your courses.`)} rel="noopener noreferrer" className="flex items-center gap-2 !text-white/90 no-underline hover:underline"><MessageCircle size={14} aria-hidden="true" />WhatsApp</a>}
            {settings.email && <a href={`mailto:${settings.email}`} className="flex items-center gap-2 !text-white/90 no-underline hover:underline"><Mail size={14} aria-hidden="true" />{settings.email}</a>}
          </p>
          <p className="flex items-center gap-5 whitespace-nowrap">
            <Link href="/courses" className="!text-white/90 no-underline hover:underline">Courses</Link>
            <Link href="/faq" className="!text-white/90 no-underline hover:underline">FAQ</Link>
            <Link href="/contact" className="font-bold !text-white no-underline hover:underline">Enquire now</Link>
          </p>
        </div>
      </div>
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
        <Wordmark settings={settings} light />
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="font-display text-[0.95rem] font-bold !text-white no-underline hover:!text-gold">
              {l.label}
            </Link>
          ))}
          <Link href="/contact" className="btn btn-gold btn-sm !rounded-md">Enquire now</Link>
        </nav>
        <MobileNav links={LINKS} />
      </div>
    </header>
  );
}
