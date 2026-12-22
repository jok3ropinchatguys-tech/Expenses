import Image from "next/image";
import Link from "next/link";
import { mediaUrl } from "@/lib/data";
import type { SiteSettings } from "@/lib/types";

export function Wordmark({ settings, light = false }: { settings: SiteSettings; light?: boolean }) {
  const logo = settings.logo?.path ? mediaUrl(settings.logo.path) : undefined;
  return (
    <Link href="/" className="flex items-center gap-3 no-underline" aria-label={`${settings.instituteName} — home`}>
      {logo ? (
        <span className={`flex h-10 w-14 shrink-0 items-center justify-center ${light ? "rounded-sm bg-[#ffffff] px-1.5" : ""}`}>
          <Image src={logo} alt="" width={323} height={203} className="h-auto max-h-9 w-auto" priority />
        </span>
      ) : (
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-content-center rounded-lg border border-[#d4b483]/70 bg-[#12161f] font-serif text-xl font-bold leading-none tracking-tight text-transparent shadow-[0_0_18px_-4px_rgba(212,180,131,0.5)] [background-clip:padding-box] [-webkit-background-clip:text]">
          <span className="bg-[linear-gradient(135deg,#f1dcb0,#b8935a)] bg-clip-text text-transparent" style={{ fontFamily: "var(--font-serif, Georgia, serif)" }}>SP</span>
        </span>
      )}
      <span className="leading-none">
        <span className={`block font-display text-[1.35rem] font-extrabold tracking-tight ${light ? "text-white" : "text-navy"}`}>
          {settings.shortName.toUpperCase()}
        </span>
        <span className={`mt-1 block text-[0.62rem] font-bold uppercase tracking-[0.16em] ${light ? "text-white/80" : "text-brand"}`}>
          Institute of Technology
        </span>
      </span>
    </Link>
  );
}
