import { getRepo } from "@/lib/data";
import { requireOwner } from "@/lib/auth/session";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Site settings" };

export default async function SiteSettingsPage() {
  await requireOwner();
  const repo = getRepo();
  const s = await repo.getSettings();
  return (
    <div className="max-w-3xl">
      <h1 className="!text-3xl">Site settings</h1>
      <p className="mt-2 text-muted">Institute details, contact information and key homepage and About-page text. Empty optional fields are hidden on the website.</p>
      <SettingsForm s={s} logoUrl={s.logo?.path ? repo.mediaUrl(s.logo.path) : undefined} />
    </div>
  );
}
