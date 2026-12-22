import Image from "next/image";
import Link from "next/link";
import { mediaUrl } from "@/lib/data";
import type { SiteSettings } from "@/lib/types";

export function Wordmark({ settings, light = false }: { settings: SiteSettings; light?: boolean }) {
  const logo = settings.logo?.path ? mediaUrl(settings.logo.path) : undefined;
  return (
    <Link href="/" className="flex items-center gap-3 no-underline" aria-label={`${settings.instituteName} — home`}>
      <span className={`flex h-10 w-14 shrink-0 items-center justify-center ${light ? "rounded-sm bg-[#ffffff] px-1.5" : ""}`}>
        <Image src={logo ?? `${process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1" ? process.env.NEXT_PUBLIC_BASE_PATH ?? "" : ""}/brand/logo-mark.png`} alt="" width={323} height={203} className="h-auto max-h-9 w-auto" priority />
      </span>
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
