"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepo } from "@/lib/data";
import { requireAdmin, requireOwner, signIn, signOut } from "@/lib/auth/session";
import { faqsFormSchema, fieldErrors } from "@/lib/schemas";
import { storeUpload } from "@/lib/admin/uploads";
import { audit } from "@/lib/admin/audit";
import { digitsOnly } from "@/lib/format";
import type { SiteSettings } from "@/lib/types";
import { redirect } from "next/navigation";

export interface SettingsState {
  ok?: boolean;
  errors?: Record<string, string>;
  message?: string;
}

const text = (max: number) => z.string().trim().max(max).default("");
const url = z
  .string()
  .trim()
  .max(500)
  .default("")
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Must start with https://");

const schema = z.object({
  instituteName: text(120).pipe(z.string().min(2, "Required")),
  shortName: text(40).pipe(z.string().min(2, "Required")),
  tagline: text(160),
  description: text(500),
  phone: text(30),
  phoneSecondary: text(30),
  whatsapp: text(20).transform(digitsOnly),
  email: z.string().trim().max(200).default("").refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email"),
  addressLine: text(300),
  city: text(80),
  state: text(80),
  postalCode: text(12),
  country: text(60),
  hours: text(400),
  mapsUrl: url,
  mapsEmbedUrl: url,
  siteUrl: url,
  facebook: url, instagram: url, youtube: url, linkedin: url, x: url,
  heroEyebrow: text(120), heroTitle: text(200), heroSummary: text(500), heroPrimaryCta: text(40), heroSecondaryCta: text(40),
  whyTitle: text(160),
  whyItems: z.string().default("[]").transform((v, ctx) => {
    try {
      return JSON.parse(v) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Invalid data" });
      return z.NEVER;
    }
  }).pipe(z.array(z.object({ id: z.string(), title: z.string().trim().min(1).max(120), body: z.string().trim().max(600) })).max(8)),
  approachTitle: text(120), approachBody: text(3000),
  announcementText: text(200), announcementShow: z.string().optional().transform((v) => v === "on"),
  aboutIntro: text(4000), aboutMission: text(4000), aboutHistory: text(4000), aboutFacilities: text(4000),
  footerText: text(240),
  seoTitle: text(70), seoDescription: text(170),
  enquiryNotice: text(240), batches: text(4000), retentionContact: text(200),
  logoAlt: text(120),
});

export async function saveSettings(_p: SettingsState, fd: FormData): Promise<SettingsState> {
  const user = await requireOwner();
  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please fix the highlighted fields. Nothing was saved." };
  const d = parsed.data;
  const repo = getRepo();
  const prev = await repo.getSettings();

  let logo = prev.logo;
  const logoFile = fd.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    const res = await storeUpload(logoFile, { folder: "site", allow: ["image"], alt: d.logoAlt || d.instituteName, actorId: user.id === "local-dev" ? null : user.id });
    if (!res.ok) return { errors: { logo: res.error }, message: "The logo could not be uploaded." };
    if (prev.logo?.path) await repo.deleteFile(prev.logo.path).catch(() => undefined);
    logo = { path: res.asset.path, alt: d.logoAlt || d.instituteName };
  } else if (fd.get("removeLogo") === "on") {
    if (prev.logo?.path) await repo.deleteFile(prev.logo.path).catch(() => undefined);
    logo = undefined;
  }

  const next: SiteSettings = {
    ...prev,
    instituteName: d.instituteName, shortName: d.shortName, tagline: d.tagline, description: d.description,
    logo,
    phone: d.phone, phoneSecondary: d.phoneSecondary, whatsapp: d.whatsapp, email: d.email,
    addressLine: d.addressLine, city: d.city, state: d.state, postalCode: d.postalCode, country: d.country,
    hours: d.hours, mapsUrl: d.mapsUrl, mapsEmbedUrl: d.mapsEmbedUrl, siteUrl: d.siteUrl,
    social: { facebook: d.facebook, instagram: d.instagram, youtube: d.youtube, linkedin: d.linkedin, x: d.x },
    hero: { eyebrow: d.heroEyebrow, title: d.heroTitle, summary: d.heroSummary, primaryCta: d.heroPrimaryCta, secondaryCta: d.heroSecondaryCta },
    whyLearn: { title: d.whyTitle, items: d.whyItems },
    learningApproach: { title: d.approachTitle, body: d.approachBody },
    announcement: { text: d.announcementText, show: d.announcementShow },
    about: { intro: d.aboutIntro, mission: d.aboutMission, history: d.aboutHistory, facilities: d.aboutFacilities },
    footerText: d.footerText,
    seo: { ...prev.seo, title: d.seoTitle, description: d.seoDescription },
    enquiryNotice: d.enquiryNotice,
    batches: d.batches,
    retentionContact: d.retentionContact,
  };
  try {
    await repo.saveSettings(next, user.id === "local-dev" ? null : user.id);
  } catch {
    return { message: "Settings could not be saved. Please try again." };
  }
  await audit(user, "settings.update", "settings", "1", "Site settings updated");
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function saveFaqs(_p: SettingsState, fd: FormData): Promise<SettingsState> {
  const user = await requireAdmin();
  const parsed = faqsFormSchema.safeParse(fd.get("faqs") ?? "[]");
  if (!parsed.success) return { message: "Every question needs both a question and an answer." };
  await getRepo().saveGeneralFaqs(parsed.data);
  await audit(user, "faqs.update", "general_faqs", undefined, `${parsed.data.length} FAQs saved`);
  revalidatePath("/", "layout");
  return { ok: true, message: "FAQs saved." };
}

export async function loginAction(_p: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const res = await signIn(email, password);
  if (!res.ok) return { error: res.error };
  redirect("/admin");
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}
