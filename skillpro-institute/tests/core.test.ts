import { describe, expect, it } from "vitest";
import { SEED_COURSES } from "@/lib/seed";
import { publicFee, toPublicCourse } from "@/lib/publicize";
import { courseFormSchema, enquirySchema } from "@/lib/schemas";
import { sniff } from "@/lib/admin/uploads";
import { makeLocalToken, verifyLocalToken } from "@/lib/auth/session";
import { safeUrl } from "@/lib/markdown";
import { slugify } from "@/lib/format";
import type { Course } from "@/lib/types";

const base = SEED_COURSES[0];
const c = (p: Partial<Course>): Course => ({ ...base, ...p });

describe("course publication", () => {
  it("never exposes drafts or archived courses", () => {
    expect(toPublicCourse(c({ status: "draft" }))).toBeNull();
    expect(toPublicCourse(c({ status: "archived" }))).toBeNull();
    expect(toPublicCourse(c({ status: "published" }))).not.toBeNull();
  });
  it("seed contains an unpublished draft (VAT) pending confirmation", () => {
    expect(SEED_COURSES.find((x) => x.slug === "vat")?.status).toBe("draft");
  });
});

describe("pricing privacy", () => {
  it("does not leak the amount for enquire/hidden modes", () => {
    const enq = toPublicCourse(c({ priceMode: "enquire", price: 4999 }))!;
    const hid = toPublicCourse(c({ priceMode: "hidden", price: 4999 }))!;
    expect(JSON.stringify(enq)).not.toContain("4999");
    expect(JSON.stringify(hid)).not.toContain("4999");
  });
  it("missing price falls back to enquiry, never zero", () => {
    expect(publicFee(c({ priceMode: "exact", price: null })).kind).toBe("enquire");
    expect(publicFee(c({ priceMode: "exact", price: 0 })).kind).toBe("enquire");
  });
  it("shows original price only when higher and inside the offer window", () => {
    const now = new Date("2026-06-15");
    const f = (o: Partial<Course>) => publicFee(c({ priceMode: "exact", price: 100, ...o }), now);
    expect(f({ originalPrice: 150 })).toMatchObject({ originalAmount: 150 });
    expect(f({ originalPrice: 90 })).not.toHaveProperty("originalAmount", 90);
    expect((f({ originalPrice: 150, offerEnd: "2026-06-01" }) as { originalAmount?: number }).originalAmount).toBeUndefined();
  });
  it("strips internal fields", () => {
    const p = toPublicCourse(c({ seo: { focusTopic: "secret" }, updatedBy: "x", priceReviewedAt: "2026-01-01" }))!;
    expect(JSON.stringify(p)).not.toMatch(/secret|priceReviewedAt|updatedBy/);
  });
});

describe("validation", () => {
  const valid = { title: "T", slug: "t-1", summary: "s", status: "draft", priceMode: "enquire", price: "", originalPrice: "", currency: "INR", faqs: "[]", modules: "[]" };
  it("accepts a minimal course", () => expect(courseFormSchema.safeParse({ ...valid, title: "Tally" }).success).toBe(true));
  it("rejects bad slugs and exact mode without a fee", () => {
    expect(courseFormSchema.safeParse({ ...valid, title: "Tally", slug: "Bad Slug" }).success).toBe(false);
    expect(courseFormSchema.safeParse({ ...valid, title: "Tally", priceMode: "exact" }).success).toBe(false);
  });
  it("requires consent and rejects honeypot fills", () => {
    const e = { name: "Asha", phone: "98765 43210", contactMethod: "phone" };
    expect(enquirySchema.safeParse(e).success).toBe(false);
    expect(enquirySchema.safeParse({ ...e, consent: "on" }).success).toBe(true);
    expect(enquirySchema.safeParse({ ...e, consent: "on", website: "spam" }).success).toBe(false);
  });
});

describe("security helpers", () => {
  it("detects real file types from bytes, not names", () => {
    expect(sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.ext).toBe("png");
    expect(sniff(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
  });
  it("signed local session tokens verify, expire and resist tampering", () => {
    const t = makeLocalToken("a@b.c", 1000);
    expect(verifyLocalToken(t, 2000)).toBe("a@b.c");
    expect(verifyLocalToken(t, 1000 + 9 * 3600_000)).toBeNull();
    expect(verifyLocalToken(t.replace(/.$/, "0"), 2000)).toBeNull();
  });
  it("only allows safe link schemes", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("//evil.com")).toBeNull();
    expect(safeUrl("https://x.com")).toBe("https://x.com");
    expect(safeUrl("/courses")).toBe("/courses");
  });
  it("slugifies", () => expect(slugify("Tally + GST")).toBe("tally-plus-gst"));
});
