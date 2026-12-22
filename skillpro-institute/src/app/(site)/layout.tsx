import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { getPublicCourses, getSettings } from "@/lib/data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, courses] = await Promise.all([getSettings(), getPublicCourses()]);
  return (
    <div className="lux">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:font-bold">
        Skip to content
      </a>
      <SiteHeader settings={settings} />
      <main id="main">{children}</main>
      <WhatsAppFloat number={settings.whatsapp} shortName={settings.shortName} />
      <SiteFooter settings={settings} courses={courses.filter((c) => c.status === "published")} />
    </div>
  );
}
