/**
 * Learning paths. Each path lists course slugs in the order our combined programs teach them,
 * so "Level 1, 2, 3…" is the step in that order. Titles, durations and outlines come from the live course data.
 */
export interface LearningPath { id: string; title: string; subtitle: string; slugs: string[] }

export const PATHS: LearningPath[] = [
  { id: "accounting-tax", title: "Accounting & Taxation", subtitle: "From Tally Prime to Goods and Services Tax, Income Tax and Tax Deducted at Source.", slugs: ["tally-prime", "gst", "income-tax", "tds"] },
  { id: "payroll", title: "Payroll & Compliance", subtitle: "Add payroll to your accounts and compliance skills.", slugs: ["tally-prime", "payroll"] },
  { id: "office", title: "Office Productivity", subtitle: "Microsoft Office, then Advanced Excel for data and reports.", slugs: ["microsoft-office", "advanced-excel-fastrack"] },
  { id: "software", title: "Software Development", subtitle: "Full stack development with Python or Java.", slugs: ["python-full-stack-development", "java-full-stack-development"] },
  { id: "communication", title: "Communication", subtitle: "Spoken English from beginner to advanced.", slugs: ["spoken-english"] },
];
