import Link from "next/link";
import type { SiteSettings } from "@/lib/types";
import { telHref, waLink } from "@/lib/format";
import { Wordmark } from "./Wordmark";

export function SiteFooter({ settings, courses }: { settings: SiteSettings; courses: { slug: string; title: string }[] }) {
  const address = [settings.addressLine, settings.city, [settings.state, settings.postalCode].filter(Boolean).join(" "), settings.country]
    .filter(Boolean)
    .join(", ");
  const social = Object.entries(settings.social).filter(([, v]) => v);
  return (
    <footer className="bg-navy text-white/85">
      <div className="border-b border-white/15">
        <div className="wrap flex flex-col items-start justify-between gap-5 py-8 md:flex-row md:items-center">
          <div>
            <p className="font-display text-xl font-bold !text-white">Questions about a course? Talk to us.</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              {[settings.phone, settings.phoneSecondary].filter(Boolean).map((p) => (
                <a key={p} href={telHref(p)} className="num font-semibold !text-white/90 no-underline hover:underline">{p}</a>
              ))}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="btn btn-gold">Enquire now</Link>
            {settings.whatsapp && (
              <a href={waLink(settings.whatsapp, `Hello ${settings.shortName}, I would like to know more about your courses.`)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost-light">
                WhatsApp {settings.whatsapp.replace(/^91/, "+91 ")}
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Wordmark settings={settings} light />
          {settings.footerText && <p className="mt-5 max-w-sm text-sm text-white/75">{settings.footerText}</p>}
          <address className="mt-5 text-sm not-italic leading-relaxed text-white/85">
            <span className="font-semibold text-white">{settings.instituteName}</span>
            <br />
            {address}
          </address>
        </div>
        <div>
          <h2 className="!text-sm !font-bold uppercase tracking-[0.14em] !text-white">Courses</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {courses.slice(0, 8).map((c) => (
              <li key={c.slug}>
                <Link href={`/courses/${c.slug}`} className="!text-white/85 underline-offset-4 hover:underline">
                  {c.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/courses" className="!font-semibold !text-white underline underline-offset-4">
                All courses
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="!text-sm !font-bold uppercase tracking-[0.14em] !text-white">Contact</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {[settings.phone, settings.phoneSecondary].filter(Boolean).map((p) => (
              <li key={p}>
                <a href={telHref(p)} className="num !text-white/90 underline-offset-4 hover:underline">
                  {p}
                </a>
              </li>
            ))}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="!text-white/90 underline-offset-4 hover:underline">
                  {settings.email}
                </a>
              </li>
            )}
            {settings.hours && <li className="whitespace-pre-line text-white/75">{settings.hours}</li>}
            {social.map(([k, v]) => (
              <li key={k}>
                <a href={v} rel="noopener noreferrer" className="!text-white/90 capitalize underline-offset-4 hover:underline">
                  {k === "x" ? "X (Twitter)" : k}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-white/70">
          <p>© {new Date().getFullYear()} {settings.instituteName}</p>
          <p className="flex gap-5">
            <Link href="/privacy-policy" className="!text-white/80 underline-offset-4 hover:underline">Privacy policy</Link>
            <Link href="/terms" className="!text-white/80 underline-offset-4 hover:underline">Terms</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
