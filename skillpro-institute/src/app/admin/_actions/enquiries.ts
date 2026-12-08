"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { requireAdmin, requireOwner } from "@/lib/auth/session";
import { enquiryUpdateSchema } from "@/lib/schemas";
import { audit } from "@/lib/admin/audit";
import type { Enquiry } from "@/lib/types";

export async function updateEnquiry(fd: FormData) {
  const user = await requireAdmin();
  const parsed = enquiryUpdateSchema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return;
  await getRepo().updateEnquiry(parsed.data.id, { status: parsed.data.status as Enquiry["status"], notes: parsed.data.notes });
  await audit(user, "enquiry.update", "enquiry", parsed.data.id, `Status set to ${parsed.data.status}`);
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
}

/** Deleting personal data is owner-only and audited (retention policy: README). */
export async function deleteEnquiry(fd: FormData) {
  const user = await requireOwner();
  const id = String(fd.get("id"));
  await getRepo().deleteEnquiry(id);
  await audit(user, "enquiry.delete", "enquiry", id, "Enquiry deleted");
  revalidatePath("/admin/enquiries");
  redirect("/admin/enquiries");
}

/** Anonymise: keep the course interest and status for statistics, remove the personal details. */
export async function anonymiseEnquiry(fd: FormData) {
  const user = await requireAdmin();
  const repo = getRepo();
  const id = String(fd.get("id"));
  const e = (await repo.listEnquiries()).find((x) => x.id === id);
  if (!e) return;
  // Re-create the record without personal details (delete + insert keeps both backends simple).
  await repo.deleteEnquiry(id);
  await repo.createEnquiry({ ...e, name: "Anonymised", phone: "0000000000", email: undefined, message: undefined, notes: "" });
  await audit(user, "enquiry.anonymise", "enquiry", id, "Personal details removed");
  revalidatePath("/admin/enquiries");
  redirect("/admin/enquiries");
}
