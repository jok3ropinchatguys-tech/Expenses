import { z } from "zod";
import { COURSE_STATUSES, DELIVERY_MODES, ENQUIRY_STATUSES, LEVELS } from "./types";

const trimmed = (max: number) => z.string().trim().max(max);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug is required")
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens only");

const money = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z.number().finite().nonnegative("Must be zero or more").max(10_000_000).nullable(),
);

const isoDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date");

const lines = z
  .string()
  .optional()
  .transform((v) =>
    (v ?? "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 100),
  );

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^https:\/\/[^\s]+$/i.test(v), "Must start with https://");

export const moduleSchema = z.object({
  id: z.string().min(1),
  title: trimmed(200).min(1, "Module title is required"),
  description: optional(1000),
  duration: optional(60),
  topics: z.array(trimmed(200).min(1)).max(100),
});

export const faqSchema = z.object({
  id: z.string().min(1),
  question: trimmed(300).min(1, "Question is required"),
  answer: trimmed(3000).min(1, "Answer is required"),
});

const jsonArray = <T extends z.ZodTypeAny>(item: T) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v) return [] as unknown[];
      try {
        const parsed = JSON.parse(v);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        ctx.addIssue({ code: "custom", message: "Invalid data" });
        return z.NEVER;
      }
    })
    .pipe(z.array(item));

export const courseFormSchema = z
  .object({
    id: z.string().optional(),
    title: trimmed(160).min(2, "Title is required"),
    slug: slugSchema,
    summary: trimmed(400).min(1, "A short summary is required"),
    description: trimmed(8000).optional().default(""),
    categoryId: z.string().optional().transform((v) => (v ? v : null)),
    status: z.enum(COURSE_STATUSES as [string, ...string[]]),
    featured: z.string().optional().transform((v) => v === "on"),
    displayOrder: z.preprocess((v) => (v === "" || v == null ? 0 : Number(v)), z.number().int().min(0).max(100000)),
    trainerName: optional(120),
    trainerBio: optional(1500),

    level: optional(60),
    duration: optional(120),
    deliveryMode: optional(60),
    languages: optional(120),
    eligibility: optional(1000),
    audience: lines,
    outcomes: lines,
    tools: lines,
    certificateInfo: optional(300),
    relatedIds: z.array(z.string()).default([]),
    faqs: jsonArray(faqSchema),

    priceMode: z.enum(["exact", "starting", "enquire", "hidden"]),
    price: money,
    originalPrice: money,
    currency: trimmed(3).min(3).default("INR"),
    paymentInfo: optional(500),
    offerStart: isoDate,
    offerEnd: isoDate,
    priceNote: optional(500),
    priceReviewedAt: isoDate,

    modules: jsonArray(moduleSchema),

    coverAlt: optional(250),
    coverCaption: optional(250),
    infographicAlt: optional(500),
    infographicCaption: optional(500),

    seoTitle: optional(70),
    seoDescription: optional(170),
    canonicalUrl: httpUrl,
    focusTopic: optional(120),
    noindex: z.string().optional().transform((v) => v === "on"),
  })
  .superRefine((v, ctx) => {
    if ((v.priceMode === "exact" || v.priceMode === "starting") && (v.price == null || v.price <= 0)) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Enter a fee, or switch the display mode to “Enquire for fee”" });
    }
    if (v.originalPrice != null && v.price != null && v.originalPrice <= v.price) {
      ctx.addIssue({ code: "custom", path: ["originalPrice"], message: "Original price must be higher than the current price, or leave it empty" });
    }
    if (v.offerStart && v.offerEnd && v.offerEnd < v.offerStart) {
      ctx.addIssue({ code: "custom", path: ["offerEnd"], message: "Offer end must be after offer start" });
    }
  });
export type CourseForm = z.infer<typeof courseFormSchema>;

export const categorySchema = z.object({
  id: z.string().optional(),
  name: trimmed(100).min(2, "Name is required"),
  slug: slugSchema,
  description: trimmed(600).optional().default(""),
  displayOrder: z.preprocess((v) => (v === "" || v == null ? 0 : Number(v)), z.number().int().min(0).max(100000)),
});

export const enquirySchema = z.object({
  name: trimmed(100).min(2, "Please enter your name"),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s\-()]/g, ""))
    .refine((v) => /^\+?\d{10,14}$/.test(v), "Enter a valid phone number (10–14 digits)"),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || z.email().safeParse(v).success, "Enter a valid email address"),
  courseId: z.string().trim().max(64).optional().transform((v) => (v ? v : undefined)),
  contactMethod: z.enum(["phone", "whatsapp", "email"]),
  message: trimmed(1500).optional().transform((v) => (v ? v : undefined)),
  consent: z.literal("on", { error: "Please agree to the privacy policy so we can contact you" }),
  website: z.string().max(0).optional(), // honeypot
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const enquiryUpdateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(ENQUIRY_STATUSES as [string, ...string[]]),
  notes: trimmed(4000).default(""),
});

export const faqsFormSchema = jsonArray(
  z.object({
    id: z.string().min(1),
    question: trimmed(300).min(1),
    answer: trimmed(3000).min(1),
    published: z.boolean().default(true),
  }),
);

export const LEVEL_OPTIONS = LEVELS;
export const DELIVERY_OPTIONS = DELIVERY_MODES;

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
