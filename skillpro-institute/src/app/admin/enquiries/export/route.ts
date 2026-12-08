import { NextResponse, type NextRequest } from "next/server";
import { getRepo } from "@/lib/data";
import { getAdminUser } from "@/lib/auth/session";
import { audit } from "@/lib/admin/audit";

/** Owner-only CSV export of enquiries (personal data). Every export is written to the audit log. */
const cell = (v: string | undefined | null) => {
  let s = (v ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: NextRequest) {
  const user = await getAdminUser();
  if (!user) return new NextResponse("Unauthorised", { status: 401 });
  if (user.role !== "owner") return new NextResponse("Forbidden", { status: 403 });
  const p = req.nextUrl.searchParams;
  const q = (p.get("q") ?? "").toLowerCase(), status = p.get("status"), course = p.get("course"), from = p.get("from"), to = p.get("to");
  const rows = (await getRepo().listEnquiries()).filter((e) => {
    const day = e.createdAt.slice(0, 10);
    return (!q || `${e.name} ${e.phone} ${e.email ?? ""}`.toLowerCase().includes(q)) && (!status || e.status === status) && (!course || e.courseTitle === course) && (!from || day >= from) && (!to || day <= to);
  });
  const header = ["Received", "Name", "Phone", "Email", "Course", "Preferred contact", "Status", "Message", "Notes"];
  const csv = [header.map(cell).join(","), ...rows.map((e) => [e.createdAt, e.name, e.phone, e.email, e.courseTitle, e.contactMethod, e.status, e.message, e.notes].map(cell).join(","))].join("\r\n");
  await audit(user, "enquiry.export", "enquiry", undefined, `Exported ${rows.length} enquiries to CSV`);
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
