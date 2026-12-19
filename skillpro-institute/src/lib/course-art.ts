import fs from "node:fs";
import path from "node:path";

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

/** Alt text for each course's primary thumbnail (branded card with the official logo). */
const PHOTO_ALT: Record<string, string> = {
  "tally-prime": "Tally Prime logo on a Skill Pro course card",
  gst: "Goods and Services Tax (Government of India) logo on a Skill Pro course card",
  "income-tax": "Income Tax Department e-Filing logo on a Skill Pro course card",
  tds: "TDS Centralized Processing Cell (TRACES) logo on the Tax Deducted at Source course card",
  payroll: "Payroll course card",
  "microsoft-office": "Microsoft Word, Excel and PowerPoint logos on a Skill Pro course card",
  "advanced-excel-fastrack": "Microsoft Excel logo on a Skill Pro course card",
  "python-full-stack-development": "Python logo on a Skill Pro course card",
  "java-full-stack-development": "Java logo on a Skill Pro course card",
  "spoken-english": "Spoken English course card",
  "tally-gst": "Tally Prime and GST combined program card",
  "tally-gst-income-tax": "Tally Prime, GST and Income Tax combined program card",
  "tally-gst-income-tax-tds": "Tally Prime, GST, Income Tax and TDS combined program card",
  "corporate-accounting-masterclass": "Corporate Accounting Masterclass combined program card",
  "executive-office-automation": "Executive Office Automation combined program card",
};

export interface GalleryItem { file: string; alt: string; caption: string; source: string }
const GOV = (site: string) => `Screenshot of ${site} (Government of India), captured for course information`;
/** Extra images shown on the course detail page. */
export const GALLERY: Record<string, GalleryItem[]> = {
  gst: [{ file: "gst-returns-portal.webp", alt: "GST portal page listing return-filing guides including GSTR-1 and GSTR-3B", caption: "Filing returns on the GST portal", source: GOV("gst.gov.in") }],
  "income-tax": [
    { file: "income-tax-itr-forms.webp", alt: "Income Tax e-Filing portal page showing the ITR forms for salaried individuals", caption: "ITR forms on the e-Filing portal", source: GOV("incometax.gov.in") },
    { file: "income-tax-portal-home.webp", alt: "Income Tax e-Filing portal home page", caption: "The Income Tax e-Filing portal", source: GOV("incometax.gov.in") },
  ],
  "microsoft-office": [
    { file: "word-interface.webp", alt: "Microsoft Word document editing interface", caption: "Microsoft Word", source: "Microsoft 365 product page (microsoft.com)" },
    { file: "excel-interface.webp", alt: "Microsoft Excel worksheet with a line chart and a data table", caption: "Microsoft Excel", source: "Microsoft 365 product page (microsoft.com)" },
    { file: "powerpoint-interface.webp", alt: "Microsoft PowerPoint slide editor with a slide thumbnail list", caption: "Microsoft PowerPoint", source: "Microsoft 365 product page (microsoft.com)" },
  ],
  "advanced-excel-fastrack": [{ file: "excel-ui-crop.webp", alt: "Microsoft Excel spreadsheet with a chart and a data table", caption: "Microsoft Excel", source: "Microsoft 365 product page (microsoft.com)" }],
  "python-full-stack-development": [{ file: "python-vscode-docs.webp", alt: "Python in Visual Studio Code documentation page", caption: "Python in Visual Studio Code", source: "code.visualstudio.com (Microsoft)" }],
};

export interface CourseArt { src: string; alt: string; logos: { name: string; src: string }[]; parts?: { src: string; alt: string }[] }

export function courseGallery(slug: string): (GalleryItem & { src: string })[] {
  return (GALLERY[slug] ?? [])
    .filter((g) => fs.existsSync(path.join(process.cwd(), "public", "course-photos", "gallery", g.file)))
    .map((g) => ({ ...g, src: `${base}/course-photos/gallery/${g.file}` }));
}

export function courseArt(slug: string): CourseArt | null {
  const hasPhoto = fs.existsSync(path.join(process.cwd(), "public", "course-photos", `${slug}.webp`));
  if (hasPhoto) return { src: `${base}/course-photos/${slug}.webp`, alt: PHOTO_ALT[slug] ?? "Course card", logos: [] };
  if (fs.existsSync(path.join(process.cwd(), "public", "course-art", `${slug}.svg`))) {
    return { src: `${base}/course-art/${slug}.svg`, alt: ALT[slug] ?? "Course illustration", logos: [] };
  }
  return null;
}
