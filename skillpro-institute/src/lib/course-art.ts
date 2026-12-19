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

/** Alt text for the licensed course photographs (Unsplash licence). */
const PHOTO_ALT: Record<string, string> = {
  "tally-prime": "Laptop showing a business revenue dashboard beside a notebook on a desk",
  gst: "Business forms and invoices spread on a desk beside a pen",
  "income-tax": "Hand holding a phone calculator over tax papers",
  tds: "Indian rupee notes and coins with a pen on a white desk",
  payroll: "Colleagues working together in a bright open office",
  vat: "Stock-market style chart on a screen",
  "microsoft-office": "Hands typing a document on a laptop",
  "advanced-excel-fastrack": "Laptop showing a business analytics dashboard",
  "python-full-stack-development": "Developer's monitor showing code and a web interface",
  "java-full-stack-development": "Laptop showing code on a tidy desk",
  "spoken-english": "Students smiling and learning together in a classroom",
  "tally-gst": "Tax forms and a calculator beside a coffee cup",
  "tally-gst-income-tax": "Close-up of tax forms on a desk",
  "tally-gst-income-tax-tds": "Analytics dashboard on a tablet screen",
  "corporate-accounting-masterclass": "Smiling professional standing in a modern office",
  "executive-office-automation": "Training session with learners using laptops around a table",
};

export interface CourseArt { src: string; alt: string; logos: { name: string; src: string }[] }

export function courseArt(slug: string): CourseArt | null {
  const photo = path.join(process.cwd(), "public", "course-photos", `${slug}.webp`);
  const hasPhoto = fs.existsSync(photo);
  const file = path.join(process.cwd(), "public", "course-art", `${slug}.svg`);
  if (!hasPhoto && !fs.existsSync(file)) return null;
  const logos = toolsForCourse(slug)
    .map((t) => ({ name: t.name, ext: ["svg", "png"].find((e) => fs.existsSync(path.join(process.cwd(), "public", "logos", `${t.file}.${e}`))), file: t.file }))
    .filter((l) => l.ext)
    .map((l) => ({ name: l.name, src: `${base}/logos/${l.file}.${l.ext}` }));
  return hasPhoto
    ? { src: `${base}/course-photos/${slug}.webp`, alt: PHOTO_ALT[slug] ?? "Course photo", logos }
    : { src: `${base}/course-art/${slug}.svg`, alt: ALT[slug] ?? "Course illustration", logos };
}
