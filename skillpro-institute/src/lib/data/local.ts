import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NotConfiguredError, type Repo } from "./repo";
import { SEED_CATEGORIES, SEED_COURSES, SEED_GENERAL_FAQS, SEED_SETTINGS } from "../seed";
import type { AuditLog, Category, Course, Enquiry, Faqish, MediaAsset, SiteSettings } from "../types";

interface Store {
  settings: SiteSettings;
  categories: Category[];
  courses: Course[];
  generalFaqs: Faqish[];
  enquiries: Enquiry[];
  media: MediaAsset[];
  audit: AuditLog[];
}

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "store.json");
export const UPLOAD_DIR = path.join(DIR, "uploads");

const seedStore = (): Store => ({
  settings: structuredClone(SEED_SETTINGS),
  categories: structuredClone(SEED_CATEGORIES),
  courses: structuredClone(SEED_COURSES),
  generalFaqs: structuredClone(SEED_GENERAL_FAQS),
  enquiries: [],
  media: [],
  audit: [],
});

/**
 * File-backed repository for local development, and — with `readonly: true` — the seed-only
 * fallback used when a production deployment has no database connected yet.
 */
export class LocalRepo implements Repo {
  constructor(private readonly readonly: boolean) {}

  private async read(): Promise<Store> {
    if (this.readonly) return seedStore();
    try {
      const raw = JSON.parse(await fs.readFile(FILE, "utf8")) as Partial<Store>;
      return { ...seedStore(), ...raw };
    } catch {
      return seedStore();
    }
  }

  private async write(mutate: (s: Store) => void): Promise<void> {
    if (this.readonly) throw new NotConfiguredError();
    const s = await this.read();
    mutate(s);
    await fs.mkdir(DIR, { recursive: true });
    const tmp = `${FILE}.${randomUUID()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(s, null, 2));
    await fs.rename(tmp, FILE);
  }

  async getSettings() {
    const s = await this.read();
    return { ...SEED_SETTINGS, ...s.settings };
  }
  saveSettings(settings: SiteSettings) {
    return this.write((s) => void (s.settings = settings));
  }

  async listCategories() {
    return (await this.read()).categories;
  }
  saveCategory(c: Category) {
    return this.write((s) => {
      const i = s.categories.findIndex((x) => x.id === c.id);
      if (i >= 0) s.categories[i] = c;
      else s.categories.push(c);
    });
  }
  deleteCategory(id: string) {
    return this.write((s) => void (s.categories = s.categories.filter((c) => c.id !== id)));
  }

  async listCourses() {
    return (await this.read()).courses;
  }
  saveCourse(c: Course) {
    return this.write((s) => {
      const i = s.courses.findIndex((x) => x.id === c.id);
      if (i >= 0) s.courses[i] = c;
      else s.courses.push(c);
    });
  }
  deleteCourse(id: string) {
    return this.write((s) => {
      s.courses = s.courses.filter((c) => c.id !== id);
      for (const c of s.courses) c.relatedIds = c.relatedIds.filter((r) => r !== id);
    });
  }

  async listGeneralFaqs() {
    return (await this.read()).generalFaqs;
  }
  saveGeneralFaqs(list: Faqish[]) {
    return this.write((s) => void (s.generalFaqs = list));
  }

  createEnquiry(e: Enquiry) {
    return this.write((s) => void s.enquiries.unshift(e));
  }
  async listEnquiries() {
    return (await this.read()).enquiries;
  }
  updateEnquiry(id: string, patch: { status: Enquiry["status"]; notes: string }) {
    return this.write((s) => {
      const e = s.enquiries.find((x) => x.id === id);
      if (e) Object.assign(e, patch, { updatedAt: new Date().toISOString() });
    });
  }
  deleteEnquiry(id: string) {
    return this.write((s) => void (s.enquiries = s.enquiries.filter((e) => e.id !== id)));
  }

  async uploadFile(p: string, bytes: Uint8Array) {
    if (this.readonly) throw new NotConfiguredError();
    const target = path.join(UPLOAD_DIR, p);
    if (!target.startsWith(UPLOAD_DIR + path.sep)) throw new Error("Invalid path");
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, bytes);
  }
  async deleteFile(p: string) {
    const target = path.join(UPLOAD_DIR, p);
    if (!target.startsWith(UPLOAD_DIR + path.sep)) return;
    await fs.rm(target, { force: true });
  }
  recordMedia(asset: MediaAsset) {
    return this.write((s) => void s.media.push(asset));
  }
  mediaUrl(p: string) {
    return `/media/${p}`;
  }

  logAudit(entry: Omit<AuditLog, "id" | "createdAt">) {
    return this.write((s) => {
      s.audit.unshift({ ...entry, id: randomUUID(), createdAt: new Date().toISOString() });
      s.audit = s.audit.slice(0, 500);
    });
  }
  async listAudit(limit = 100) {
    return (await this.read()).audit.slice(0, limit);
  }
}
