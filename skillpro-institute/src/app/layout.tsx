import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "./globals.css";
import { getSettings } from "@/lib/data";
import { siteOrigin } from "@/lib/env";

export const viewport: Viewport = { themeColor: "#080d19", width: "device-width", initialScale: 1 };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteOrigin()),
    title: { default: s.seo.title, template: `%s | ${s.instituteName}` },
    description: s.seo.description,
    applicationName: s.instituteName,
    openGraph: { type: "website", siteName: s.instituteName, locale: "en_IN" },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
