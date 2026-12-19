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

/** Alt text for each course's primary image. */
const PHOTO_ALT: Record<string, string> = {
  "tally-prime": "Calculator and accounting papers on a desk",
  gst: "GST portal page listing return-filing guides including GSTR-1 and GSTR-3B",
  "income-tax": "Income Tax e-Filing portal page showing the ITR forms for salaried individuals",
  tds: "Tax forms and a calculator on a desk",
  payroll: "Indian rupee notes, coins and a pen on a desk",
  "microsoft-office": "Microsoft Word document editing interface",
  "advanced-excel-fastrack": "Microsoft Excel spreadsheet with a chart and a data table",
  "python-full-stack-development": "Python code displayed on a screen",
  "java-full-stack-development": "Laptop showing code on a desk",
  "spoken-english": "Students smiling and learning together in a classroom",
};

/** Combined programs show the primary images of the courses they contain. */
export const COMBO_PARTS: Record<string, string[]> = {
  "tally-gst": ["tally-prime", "gst"],
  "tally-gst-income-tax": ["tally-prime", "gst", "income-tax"],
  "tally-gst-income-tax-tds": ["tally-prime", "gst", "income-tax", "tds"],
  "corporate-accounting-masterclass": ["tally-prime", "gst", "income-tax", "tds"],
  "executive-office-automation": ["microsoft-office", "advanced-excel-fastrack"],
};

export interface GalleryItem { file: string; alt: string; caption: string; source: string }
const GOV = (site: string) => `Screenshot of ${site} (Government of India), captured for course information`;
/** Extra images shown on the course detail page. */
export const GALLERY: Record<string, GalleryItem[]> = {
  gst: [],
  "income-tax": [{ file: "income-tax-portal-home.webp", alt: "Income Tax e-Filing portal home page with the ITR verification banner", caption: "The Income Tax e-Filing portal home page", source: GOV("incometax.gov.in") }],
  "microsoft-office": [
    { file: "excel-interface.webp", alt: "Microsoft Excel worksheet with a line chart and a data table", caption: "Microsoft Excel", source: "Microsoft 365 product page (microsoft.com)" },
    { file: "powerpoint-interface.webp", alt: "Microsoft PowerPoint slide editor with a slide thumbnail list", caption: "Microsoft PowerPoint", source: "Microsoft 365 product page (microsoft.com)" },
  ],
  "python-full-stack-development": [{ file: "python-vscode-docs.webp", alt: "Python in Visual Studio Code documentation page", caption: "Python in Visual Studio Code", source: "code.visualstudio.com (Microsoft)" }],
};

export interface CourseArt { src: string; alt: string; logos: { name: string; src: string }[]; parts?: { src: string; alt: string }[] }

export function courseGallery(slug: string): (GalleryItem & { src: string })[] {
  return (GALLERY[slug] ?? [])
    .filter((g) => fs.existsSync(path.join(process.cwd(), "public", "course-photos", "gallery", g.file)))
    .map((g) => ({ ...g, src: `${base}/course-photos/gallery/${g.file}` }));
}

export function courseArt(slug: string): CourseArt | null {
  const parts = (COMBO_PARTS[slug] ?? [])
    .map((p) => ({ p, ok: fs.existsSync(path.join(process.cwd(), "public", "course-photos", `${p}.webp`)) }))
    .filter((x) => x.ok)
    .map((x) => ({ src: `${base}/course-photos/${x.p}.webp`, alt: PHOTO_ALT[x.p] ?? "Course image" }));
  const photo = path.join(process.cwd(), "public", "course-photos", `${slug}.webp`);
  const hasPhoto = fs.existsSync(photo);
  const file = path.join(process.cwd(), "public", "course-art", `${slug}.svg`);
  if (!hasPhoto && parts.length < 2 && !fs.existsSync(file)) return null;
  const logos = toolsForCourse(slug)
    .map((t) => ({ name: t.name, ext: ["svg", "png"].find((e) => fs.existsSync(path.join(process.cwd(), "public", "logos", `${t.file}.${e}`))), file: t.file }))
    .filter((l) => l.ext)
    .map((l) => ({ name: l.name, src: `${base}/logos/${l.file}.${l.ext}` }));
  if (!hasPhoto && parts.length >= 2) return { src: parts[0].src, alt: ALT[slug] ?? "Combined program", logos, parts };
  return hasPhoto
    ? { src: `${base}/course-photos/${slug}.webp`, alt: PHOTO_ALT[slug] ?? "Course photo", logos }
    : { src: `${base}/course-art/${slug}.svg`, alt: ALT[slug] ?? "Course illustration", logos };
}
