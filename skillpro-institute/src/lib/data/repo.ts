import type {
  AuditLog,
  Category,
  Course,
  Enquiry,
  Faqish,
  MediaAsset,
  SiteSettings,
} from "../types";

export class NotConfiguredError extends Error {
  constructor(message = "No database is connected. Configure Supabase (see README) to enable this.") {
    super(message);
    this.name = "NotConfiguredError";
  }
}

/** Storage-agnostic persistence contract. All business rules live above this layer. */
export interface Repo {
  getSettings(): Promise<SiteSettings>;
  saveSettings(s: SiteSettings, actorId: string | null): Promise<void>;

  listCategories(): Promise<Category[]>;
  saveCategory(c: Category): Promise<void>;
  deleteCategory(id: string): Promise<void>;

  listCourses(): Promise<Course[]>;
  saveCourse(c: Course): Promise<void>;
  deleteCourse(id: string): Promise<void>;

  listGeneralFaqs(): Promise<Faqish[]>;
  saveGeneralFaqs(list: Faqish[]): Promise<void>;

  createEnquiry(e: Enquiry): Promise<void>;
  listEnquiries(): Promise<Enquiry[]>;
  updateEnquiry(id: string, patch: { status: Enquiry["status"]; notes: string }): Promise<void>;
  deleteEnquiry(id: string): Promise<void>;

  uploadFile(path: string, bytes: Uint8Array, mime: string): Promise<void>;
  deleteFile(path: string): Promise<void>;
  recordMedia(asset: MediaAsset, actorId: string | null): Promise<void>;
  mediaUrl(path: string): string;

  logAudit(entry: Omit<AuditLog, "id" | "createdAt">, actorId: string | null): Promise<void>;
  listAudit(limit?: number): Promise<AuditLog[]>;
}
