import fs from "node:fs";
import path from "node:path";
import { toolsForCourse } from "./tools";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Descriptive alt text for each course illustration (for accessibility and search). */
const ALT: Record<string, string> = {
  "tally-prime": "Illustration of an accounting ledger, payment voucher and profit and loss report",
  gst: "Illustration of a tax invoice with GSTR-1, GSTR-3B and input tax credit reconciliation tiles",
  "income-tax": "Illustration of an income tax return form, tax slab chart and calculator",
  tds: "Illustration of a TDS challan, salary deduction bar and Form 16 and Form 26Q documents",
  payroll: "Illustration of a payslip with earnings and deductions, team members and an attendance calendar",
  vat: "Illustration of a sales invoice with VAT, a globe and an input versus output VAT chart",
  "microsoft-office": "Illustration of a word-processing document, a spreadsheet workbook and a presentation slide",
  "advanced-excel-fastrack": "Illustration of an Excel report with a formula bar, a dashboard chart and a pivot table",
  "python-full-stack-development": "Illustration of a code editor, a browser window and a front end to back end to database diagram",
  "java-full-stack-development": "Illustration of a code editor, a browser window and the layers of a Java application",
  "spoken-english": "Illustration of an English conversation, a group discussion, a microphone and interview practice",
  "tally-gst": "Combined program illustration: accounting ledger and GST invoice with returns",
  "tally-gst-income-tax": "Combined program illustration: accounting ledger, GST invoice and income tax return",
  "tally-gst-income-tax-tds": "Combined program illustration: accounting ledger, GST, income tax return and TDS challan",
  "corporate-accounting-masterclass": "Combined program illustration: accounting ledger, GST, income tax, TDS and payroll",
  "executive-office-automation": "Combined program illustration: office documents with an Excel dashboard",
};

export interface CourseArt { src: string; alt: string; logos: { name: string; src: string }[] }

export function courseArt(slug: string): CourseArt | null {
  const file = path.join(process.cwd(), "public", "course-art", `${slug}.svg`);
  if (!fs.existsSync(file)) return null;
  const logos = toolsForCourse(slug)
    .map((t) => ({ name: t.name, ext: ["svg", "png"].find((e) => fs.existsSync(path.join(process.cwd(), "public", "logos", `${t.file}.${e}`))), file: t.file }))
    .filter((l) => l.ext)
    .map((l) => ({ name: l.name, src: `${base}/logos/${l.file}.${l.ext}` }));
  return { src: `${base}/course-art/${slug}.svg`, alt: ALT[slug] ?? "Course illustration", logos };
}
