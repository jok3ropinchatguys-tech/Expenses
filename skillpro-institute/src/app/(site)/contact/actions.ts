"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getRepo, getPublicCourses } from "@/lib/data";
import { NotConfiguredError } from "@/lib/data/repo";
import { enquirySchema, fieldErrors } from "@/lib/schemas";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { newId } from "@/lib/format";

export interface EnquiryState {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
}

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const raw = Object.fromEntries(formData.entries()) as Record<string, string>;
  const values = { name: raw.name ?? "", phone: raw.phone ?? "", email: raw.email ?? "", courseId: raw.courseId ?? "", contactMethod: raw.contactMethod ?? "phone", message: raw.message ?? "" };

  // Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if (raw.website) redirect("/thank-you");

  const ip = clientIp(await headers());
  if (!rateLimit(`enquiry:${ip}`, 5, 60 * 60_000)) {
    return { ok: false, values, message: "You have sent several enquiries recently. Please wait a while, or call us directly." };
  }

  const parsed = enquirySchema.safeParse({ ...raw, consent: raw.consent });
  if (!parsed.success) {
    return { ok: false, values, errors: fieldErrors(parsed.error), message: "Please check the highlighted fields." };
  }
  const d = parsed.data;

  // Resolve the course title server-side from published courses; never trust a client-supplied title.
  const course = d.courseId ? (await getPublicCourses()).find((c) => c.id === d.courseId) : undefined;
  const now = new Date().toISOString();
  try {
    await getRepo().createEnquiry({
      id: newId(),
      name: d.name,
      phone: d.phone,
      email: d.email,
      courseId: course?.id ?? null,
      courseTitle: course?.title,
      contactMethod: d.contactMethod,
      message: d.message,
      consentAt: now,
      status: "new",
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
  } catch (e) {
    // Log the failure class only — never the visitor's details.
    console.error("enquiry save failed:", e instanceof NotConfiguredError ? "database not configured" : "database error");
    return { ok: false, values, message: "Sorry, we could not save your enquiry. Nothing was sent — please call us or try again shortly." };
  }
  redirect("/thank-you");
}
