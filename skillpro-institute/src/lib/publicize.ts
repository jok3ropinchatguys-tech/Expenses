import type { Course, PublicCourse, PublicFee } from "./types";

function offerWindowOpen(c: Course, now: Date): boolean {
  const today = now.toISOString().slice(0, 10);
  if (c.offerStart && today < c.offerStart) return false;
  if (c.offerEnd && today > c.offerEnd) return false;
  return true;
}

export function publicFee(c: Course, now = new Date()): PublicFee {
  if (c.priceMode === "hidden") return { kind: "none" };
  const note = c.priceNote?.trim() || undefined;
  if (c.priceMode === "enquire" || !c.price || c.price <= 0) return { kind: "enquire", note };
  const showOriginal =
    c.originalPrice != null && c.originalPrice > c.price && offerWindowOpen(c, now);
  return {
    kind: c.priceMode,
    amount: c.price,
    originalAmount: showOriginal ? (c.originalPrice as number) : undefined,
    currency: c.currency || "INR",
    paymentInfo: c.paymentInfo?.trim() || undefined,
    note,
    offerEndsOn: showOriginal && c.offerEnd ? c.offerEnd : undefined,
  };
}

/**
 * The ONLY path from a stored course to something a visitor can see. Drafts and archived
 * courses return null; hidden/enquiry-only prices are removed here, so they cannot leak
 * into HTML, JSON-LD or any public data.
 */
export function toPublicCourse(c: Course, now = new Date()): PublicCourse | null {
  if (c.status !== "published" && c.status !== "unavailable") return null;
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    summary: c.summary,
    description: c.description,
    categoryId: c.categoryId,
    featured: c.featured,
    status: c.status,
    displayOrder: c.displayOrder,
    cover: c.cover,
    trainerName: c.trainerName,
    trainerBio: c.trainerBio,
    level: c.level,
    duration: undefined, // hours and add-on details are intentionally not shown publicly
    deliveryMode: c.deliveryMode,
    languages: c.languages,
    eligibility: c.eligibility,
    audience: c.audience,
    outcomes: c.outcomes,
    tools: c.tools,
    certificateInfo: c.certificateInfo,
    faqs: c.faqs,
    relatedIds: c.relatedIds,
    fee: publicFee(c, now),
    modules: c.modules,
    infographic: c.infographic,
    syllabusPdf: c.syllabusPdf,
    seo: {
      title: c.seo.title,
      description: c.seo.description,
      canonicalUrl: c.seo.canonicalUrl,
      ogImage: c.seo.ogImage,
      noindex: Boolean(c.seo.noindex) || c.status === "unavailable",
    },
    updatedAt: c.updatedAt,
  };
}

/** Preview of how a (possibly draft) course looks to visitors. Admin preview only. */
export function toPreviewCourse(c: Course): PublicCourse {
  const asPublished: Course = { ...c, status: c.status === "unavailable" ? "unavailable" : "published" };
  return toPublicCourse(asPublished) as PublicCourse;
}
