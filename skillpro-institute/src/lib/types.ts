export type CourseStatus = "draft" | "published" | "unavailable" | "archived";
export type PriceMode = "exact" | "starting" | "enquire" | "hidden";
export type EnquiryStatus = "new" | "contacted" | "follow-up" | "closed";
export type ContactMethod = "phone" | "whatsapp" | "email";
export type Role = "owner" | "editor";

export const COURSE_STATUSES: CourseStatus[] = ["draft", "published", "unavailable", "archived"];
export const PRICE_MODES: { value: PriceMode; label: string }[] = [
  { value: "exact", label: "Show exact price" },
  { value: "starting", label: "Show “starting from” price" },
  { value: "enquire", label: "Enquire for fee (price not shown)" },
  { value: "hidden", label: "Hide fee section entirely" },
];
export const LEVELS = ["beginner", "intermediate", "advanced", "all levels", "custom"] as const;
export const DELIVERY_MODES = ["classroom", "online", "hybrid", "custom"] as const;
export const ENQUIRY_STATUSES: EnquiryStatus[] = ["new", "contacted", "follow-up", "closed"];

/** Reference to an uploaded file. `path` is a storage object path, never a user-supplied name. */
export interface MediaRef {
  path: string;
  alt?: string;
  caption?: string;
}

export interface SyllabusModule {
  id: string;
  title: string;
  description?: string;
  duration?: string;
  topics: string[];
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

export interface CourseSeo {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  ogImage?: MediaRef;
  focusTopic?: string; // editorial guidance only, never rendered publicly
  noindex?: boolean;
}

/** Full course record as stored. Contains admin-only fields: use `toPublicCourse` for visitors. */
export interface Course {
  id: string;
  slug: string;
  previousSlugs: string[];
  title: string;
  summary: string;
  description: string; // restricted markdown
  categoryId: string | null;
  status: CourseStatus;
  featured: boolean;
  displayOrder: number;
  cover?: MediaRef;
  trainerName?: string;
  trainerBio?: string;

  level?: string;
  duration?: string;
  deliveryMode?: string;
  languages?: string;
  eligibility?: string;
  audience: string[];
  outcomes: string[];
  tools: string[];
  certificateInfo?: string;
  faqs: Faq[];
  relatedIds: string[];

  priceMode: PriceMode;
  price?: number | null;
  originalPrice?: number | null;
  currency: string;
  paymentInfo?: string;
  offerStart?: string | null; // ISO date
  offerEnd?: string | null;
  priceNote?: string;
  priceReviewedAt?: string | null; // internal

  modules: SyllabusModule[];
  infographic?: MediaRef;
  syllabusPdf?: MediaRef;

  seo: CourseSeo;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string | null; // internal
}

/** What a visitor may see. Price fields are removed unless the price mode shows them. */
export interface PublicCourse {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  categoryId: string | null;
  featured: boolean;
  status: "published" | "unavailable";
  displayOrder: number;
  cover?: MediaRef;
  trainerName?: string;
  trainerBio?: string;
  level?: string;
  duration?: string;
  deliveryMode?: string;
  languages?: string;
  eligibility?: string;
  audience: string[];
  outcomes: string[];
  tools: string[];
  certificateInfo?: string;
  faqs: Faq[];
  relatedIds: string[];
  fee: PublicFee;
  modules: SyllabusModule[];
  infographic?: MediaRef;
  syllabusPdf?: MediaRef;
  seo: { title?: string; description?: string; canonicalUrl?: string; ogImage?: MediaRef; noindex: boolean };
  updatedAt: string;
}

export type PublicFee =
  | { kind: "none" } // hidden
  | { kind: "enquire"; note?: string }
  | {
      kind: "exact" | "starting";
      amount: number;
      originalAmount?: number; // only when genuinely entered and offer window is valid
      currency: string;
      paymentInfo?: string;
      note?: string;
      offerEndsOn?: string;
    };

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image?: MediaRef;
  displayOrder: number;
  archived: boolean;
}

export interface Faqish {
  id: string;
  question: string;
  answer: string;
  published: boolean;
}

export interface SiteSettings {
  instituteName: string;
  shortName: string;
  tagline: string;
  description: string; // concise factual description reused in SEO + JSON-LD
  logo?: MediaRef;
  phone: string;
  phoneSecondary: string;
  whatsapp: string; // digits with country code, e.g. 917397535538
  email: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  hours: string;
  mapsUrl: string; // link
  mapsEmbedUrl: string; // google maps embed URL
  social: { facebook: string; instagram: string; youtube: string; linkedin: string; x: string };
  siteUrl: string;
  hero: { eyebrow: string; title: string; summary: string; primaryCta: string; secondaryCta: string };
  whyLearn: { title: string; items: { id: string; title: string; body: string }[] };
  learningApproach: { title: string; body: string };
  announcement: { text: string; show: boolean }; // optional notice strip
  about: { intro: string; mission: string; history: string; facilities: string };
  footerText: string;
  seo: { title: string; description: string; ogImage?: MediaRef };
  enquiryNotice: string;
  batches?: string; // one per line: yyyy-mm-dd | course | timing | seats left
  retentionContact: string;
}

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email?: string;
  courseId?: string | null;
  courseTitle?: string;
  contactMethod: ContactMethod;
  message?: string;
  consentAt: string;
  status: EnquiryStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entity: string;
  entityId?: string;
  summary: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  role: Role;
}

export interface DashboardStats {
  published: number;
  drafts: number;
  enquiries: number;
  newEnquiries: number;
  recentCourses: { id: string; title: string; status: CourseStatus; updatedAt: string }[];
}

export interface MediaAsset {
  path: string;
  kind: "image" | "pdf";
  mime: string;
  size: number;
  alt?: string;
  caption?: string;
  courseId?: string | null;
}
