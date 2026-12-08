import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Repo } from "./repo";
import { supabaseServiceKey, supabaseUrl } from "../env";
import { SEED_SETTINGS } from "../seed";
import type {
  AuditLog,
  Category,
  Course,
  Enquiry,
  Faqish,
  MediaAsset,
  MediaRef,
  SiteSettings,
} from "../types";

export const BUCKET = "media";

type Row = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const n = (v: unknown) => (v == null ? null : Number(v));
const arr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);
const media = (path: unknown, alt?: unknown, caption?: unknown): MediaRef | undefined =>
  typeof path === "string" && path ? { path, alt: s(alt), caption: s(caption) } : undefined;

function throwOn<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

function courseToRow(c: Course): Row {
  return {
    id: c.id,
    slug: c.slug,
    previous_slugs: c.previousSlugs,
    title: c.title,
    summary: c.summary,
    description: c.description,
    category_id: c.categoryId,
    status: c.status,
    featured: c.featured,
    display_order: c.displayOrder,
    cover_path: c.cover?.path ?? null,
    cover_alt: c.cover?.alt ?? null,
    cover_caption: c.cover?.caption ?? null,
    trainer_name: c.trainerName ?? null,
    trainer_bio: c.trainerBio ?? null,
    level: c.level ?? null,
    duration: c.duration ?? null,
    delivery_mode: c.deliveryMode ?? null,
    languages: c.languages ?? null,
    eligibility: c.eligibility ?? null,
    audience: c.audience,
    outcomes: c.outcomes,
    tools: c.tools,
    certificate_info: c.certificateInfo ?? null,
    related_ids: c.relatedIds,
    price_mode: c.priceMode,
    price: c.price ?? null,
    original_price: c.originalPrice ?? null,
    currency: c.currency,
    payment_info: c.paymentInfo ?? null,
    offer_start: c.offerStart ?? null,
    offer_end: c.offerEnd ?? null,
    price_note: c.priceNote ?? null,
    price_reviewed_at: c.priceReviewedAt ?? null,
    infographic_path: c.infographic?.path ?? null,
    infographic_alt: c.infographic?.alt ?? null,
    infographic_caption: c.infographic?.caption ?? null,
    syllabus_pdf_path: c.syllabusPdf?.path ?? null,
    seo_title: c.seo.title ?? null,
    seo_description: c.seo.description ?? null,
    canonical_url: c.seo.canonicalUrl ?? null,
    og_image_path: c.seo.ogImage?.path ?? null,
    og_image_alt: c.seo.ogImage?.alt ?? null,
    focus_topic: c.seo.focusTopic ?? null,
    noindex: Boolean(c.seo.noindex),
    updated_by: c.updatedBy ?? null,
    updated_at: c.updatedAt,
  };
}

export class SupabaseRepo implements Repo {
  private db: SupabaseClient;
  constructor() {
    this.db = createClient(supabaseUrl(), supabaseServiceKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async getSettings(): Promise<SiteSettings> {
    const { data, error } = await this.db.from("site_settings").select("data").eq("id", 1).maybeSingle();
    if (error) throw new Error(`site_settings: ${error.message}`);
    const d = (data?.data ?? {}) as Partial<SiteSettings>;
    return {
      ...SEED_SETTINGS,
      ...d,
      hero: { ...SEED_SETTINGS.hero, ...d.hero },
      social: { ...SEED_SETTINGS.social, ...d.social },
      about: { ...SEED_SETTINGS.about, ...d.about },
      whyLearn: { ...SEED_SETTINGS.whyLearn, ...d.whyLearn },
      learningApproach: { ...SEED_SETTINGS.learningApproach, ...d.learningApproach },
      announcement: { ...SEED_SETTINGS.announcement, ...d.announcement },
      seo: { ...SEED_SETTINGS.seo, ...d.seo },
    };
  }
  async saveSettings(settings: SiteSettings, actorId: string | null) {
    throwOn(
      await this.db.from("site_settings").upsert({ id: 1, data: settings, updated_at: new Date().toISOString(), updated_by: actorId }),
      "save settings",
    );
  }

  async listCategories(): Promise<Category[]> {
    const rows = throwOn(await this.db.from("course_categories").select("*").order("display_order"), "categories") as Row[];
    return rows.map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
      name: r.name as string,
      description: (r.description as string) ?? "",
      image: media(r.image_path, r.image_alt),
      displayOrder: Number(r.display_order ?? 0),
      archived: Boolean(r.archived),
    }));
  }
  async saveCategory(c: Category) {
    throwOn(
      await this.db.from("course_categories").upsert({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        image_path: c.image?.path ?? null,
        image_alt: c.image?.alt ?? null,
        display_order: c.displayOrder,
        archived: c.archived,
        updated_at: new Date().toISOString(),
      }),
      "save category",
    );
  }
  async deleteCategory(id: string) {
    throwOn(await this.db.from("course_categories").delete().eq("id", id), "delete category");
  }

  async listCourses(): Promise<Course[]> {
    const [courses, modules, topics, faqs] = await Promise.all([
      this.db.from("courses").select("*").order("display_order"),
      this.db.from("course_modules").select("*").order("position"),
      this.db.from("course_topics").select("*").order("position"),
      this.db.from("course_faqs").select("*").order("position"),
    ]);
    const cr = throwOn(courses, "courses") as Row[];
    const mr = throwOn(modules, "modules") as Row[];
    const tr = throwOn(topics, "topics") as Row[];
    const fr = throwOn(faqs, "course faqs") as Row[];

    const topicsByModule = new Map<string, string[]>();
    for (const t of tr) {
      const list = topicsByModule.get(t.module_id as string) ?? [];
      list.push(t.title as string);
      topicsByModule.set(t.module_id as string, list);
    }
    return cr.map((r): Course => ({
      id: r.id as string,
      slug: r.slug as string,
      previousSlugs: arr(r.previous_slugs),
      title: r.title as string,
      summary: (r.summary as string) ?? "",
      description: (r.description as string) ?? "",
      categoryId: (r.category_id as string) ?? null,
      status: r.status as Course["status"],
      featured: Boolean(r.featured),
      displayOrder: Number(r.display_order ?? 0),
      cover: media(r.cover_path, r.cover_alt, r.cover_caption),
      trainerName: s(r.trainer_name),
      trainerBio: s(r.trainer_bio),
      level: s(r.level),
      duration: s(r.duration),
      deliveryMode: s(r.delivery_mode),
      languages: s(r.languages),
      eligibility: s(r.eligibility),
      audience: arr(r.audience),
      outcomes: arr(r.outcomes),
      tools: arr(r.tools),
      certificateInfo: s(r.certificate_info),
      faqs: fr
        .filter((f) => f.course_id === r.id)
        .map((f) => ({ id: f.id as string, question: f.question as string, answer: f.answer as string })),
      relatedIds: arr(r.related_ids),
      priceMode: r.price_mode as Course["priceMode"],
      price: n(r.price),
      originalPrice: n(r.original_price),
      currency: (r.currency as string) ?? "INR",
      paymentInfo: s(r.payment_info),
      offerStart: s(r.offer_start) ?? null,
      offerEnd: s(r.offer_end) ?? null,
      priceNote: s(r.price_note),
      priceReviewedAt: s(r.price_reviewed_at) ?? null,
      modules: mr
        .filter((m) => m.course_id === r.id)
        .map((m) => ({
          id: m.id as string,
          title: m.title as string,
          description: s(m.description),
          duration: s(m.duration),
          topics: topicsByModule.get(m.id as string) ?? [],
        })),
      infographic: media(r.infographic_path, r.infographic_alt, r.infographic_caption),
      syllabusPdf: media(r.syllabus_pdf_path),
      seo: {
        title: s(r.seo_title),
        description: s(r.seo_description),
        canonicalUrl: s(r.canonical_url),
        ogImage: media(r.og_image_path, r.og_image_alt),
        focusTopic: s(r.focus_topic),
        noindex: Boolean(r.noindex),
      },
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
      updatedBy: (r.updated_by as string) ?? null,
    }));
  }

  /** Not a single transaction: the course row is written first, then children are replaced. */
  async saveCourse(c: Course) {
    throwOn(await this.db.from("courses").upsert({ ...courseToRow(c), created_at: c.createdAt }), "save course");

    throwOn(await this.db.from("course_modules").delete().eq("course_id", c.id), "clear modules");
    if (c.modules.length) {
      throwOn(
        await this.db.from("course_modules").insert(
          c.modules.map((m, i) => ({
            id: m.id,
            course_id: c.id,
            title: m.title,
            description: m.description ?? null,
            duration: m.duration ?? null,
            position: i,
          })),
        ),
        "insert modules",
      );
      const topicRows = c.modules.flatMap((m) =>
        m.topics.map((t, i) => ({ module_id: m.id, title: t, position: i })),
      );
      if (topicRows.length) throwOn(await this.db.from("course_topics").insert(topicRows), "insert topics");
    }

    throwOn(await this.db.from("course_faqs").delete().eq("course_id", c.id), "clear faqs");
    if (c.faqs.length) {
      throwOn(
        await this.db.from("course_faqs").insert(
          c.faqs.map((f, i) => ({ id: f.id, course_id: c.id, question: f.question, answer: f.answer, position: i })),
        ),
        "insert faqs",
      );
    }
  }
  async deleteCourse(id: string) {
    throwOn(await this.db.from("courses").delete().eq("id", id), "delete course");
  }

  async listGeneralFaqs(): Promise<Faqish[]> {
    const rows = throwOn(await this.db.from("general_faqs").select("*").order("position"), "general faqs") as Row[];
    return rows.map((r) => ({
      id: r.id as string,
      question: r.question as string,
      answer: r.answer as string,
      published: Boolean(r.published),
    }));
  }
  async saveGeneralFaqs(list: Faqish[]) {
    const keep = list.map((f) => f.id);
    const existing = throwOn(await this.db.from("general_faqs").select("id"), "faqs") as Row[];
    const remove = existing.map((r) => r.id as string).filter((id) => !keep.includes(id));
    if (remove.length) throwOn(await this.db.from("general_faqs").delete().in("id", remove), "remove faqs");
    if (list.length) {
      throwOn(
        await this.db.from("general_faqs").upsert(
          list.map((f, i) => ({ id: f.id, question: f.question, answer: f.answer, published: f.published, position: i })),
        ),
        "save faqs",
      );
    }
  }

  async createEnquiry(e: Enquiry) {
    throwOn(
      await this.db.from("enquiries").insert({
        id: e.id,
        name: e.name,
        phone: e.phone,
        email: e.email ?? null,
        course_id: e.courseId ?? null,
        course_title: e.courseTitle ?? null,
        contact_method: e.contactMethod,
        message: e.message ?? null,
        consent_at: e.consentAt,
        status: e.status,
        notes: e.notes,
        created_at: e.createdAt,
      }),
      "create enquiry",
    );
  }
  async listEnquiries(): Promise<Enquiry[]> {
    const rows = throwOn(await this.db.from("enquiries").select("*").order("created_at", { ascending: false }), "enquiries") as Row[];
    return rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      phone: r.phone as string,
      email: s(r.email),
      courseId: (r.course_id as string) ?? null,
      courseTitle: s(r.course_title),
      contactMethod: r.contact_method as Enquiry["contactMethod"],
      message: s(r.message),
      consentAt: r.consent_at as string,
      status: r.status as Enquiry["status"],
      notes: (r.notes as string) ?? "",
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
    }));
  }
  async updateEnquiry(id: string, patch: { status: Enquiry["status"]; notes: string }) {
    throwOn(await this.db.from("enquiries").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id), "update enquiry");
  }
  async deleteEnquiry(id: string) {
    throwOn(await this.db.from("enquiries").delete().eq("id", id), "delete enquiry");
  }

  async uploadFile(path: string, bytes: Uint8Array, mime: string) {
    const { error } = await this.db.storage.from(BUCKET).upload(path, bytes, { contentType: mime, upsert: false, cacheControl: "31536000" });
    if (error) throw new Error(`upload: ${error.message}`);
  }
  async deleteFile(path: string) {
    await this.db.storage.from(BUCKET).remove([path]);
  }
  async recordMedia(a: MediaAsset, actorId: string | null) {
    throwOn(
      await this.db.from("media_assets").insert({
        path: a.path,
        kind: a.kind,
        mime: a.mime,
        size_bytes: a.size,
        alt: a.alt ?? null,
        caption: a.caption ?? null,
        course_id: a.courseId ?? null,
        uploaded_by: actorId,
      }),
      "record media",
    );
  }
  mediaUrl(path: string) {
    return `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${path}`;
  }

  async logAudit(entry: Omit<AuditLog, "id" | "createdAt">, actorId: string | null) {
    throwOn(
      await this.db.from("admin_audit_logs").insert({
        actor_id: actorId,
        actor_email: entry.actorEmail,
        action: entry.action,
        entity: entry.entity,
        entity_id: entry.entityId ?? null,
        summary: entry.summary,
      }),
      "audit",
    );
  }
  async listAudit(limit = 100): Promise<AuditLog[]> {
    const rows = throwOn(await this.db.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(limit), "audit") as Row[];
    return rows.map((r) => ({
      id: String(r.id),
      actorEmail: (r.actor_email as string) ?? "",
      action: r.action as string,
      entity: r.entity as string,
      entityId: s(r.entity_id),
      summary: (r.summary as string) ?? "",
      createdAt: r.created_at as string,
    }));
  }
}
