/**
 * Starter content, transcribed from the institute's own "Student & Working Professional
 * Program Guide" (PDF) and promotional brochures. It is NOT invented, but every item must be
 * confirmed by the institute before launch (see CONTENT_CHECKLIST.md). It is used:
 *   1. as the read-only fallback when no database is connected, and
 *   2. as the starting data for `npm run seed:supabase` and the local development store.
 * Delete or edit it in the Admin panel at any time.
 */
import type { Category, Course, Faqish, SiteSettings, SyllabusModule } from "./types";

const NOW = "2026-12-08T00:00:00.000Z";
const uid = (n: number, prefix = "0") =>
  `${prefix.repeat(8)}-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const CATEGORY_IDS = {
  accounting: uid(1, "c"),
  office: uid(2, "c"),
  development: uid(3, "c"),
  combined: uid(4, "c"),
  communication: uid(5, "c"),
};

export const SEED_CATEGORIES: Category[] = [
  {
    id: CATEGORY_IDS.accounting,
    slug: "accounting-taxation-payroll",
    name: "Accounting, taxation & payroll",
    description:
      "Tally Prime, Goods and Services Tax, Income Tax, Tax Deducted at Source and Payroll — the working tools of an accounts and compliance desk.",
    displayOrder: 1,
    archived: false,
  },
  {
    id: CATEGORY_IDS.office,
    slug: "office-productivity",
    name: "Office productivity",
    description: "Microsoft Office and Advanced Excel for everyday business documents, data and Management Information System reports.",
    displayOrder: 2,
    archived: false,
  },
  {
    id: CATEGORY_IDS.combined,
    slug: "combined-diploma-programs",
    name: "Combined diploma programs",
    description:
      "Bundled programs for learners who want a broader, end-to-end accounting or office skill profile.",
    displayOrder: 3,
    archived: false,
  },
  {
    id: CATEGORY_IDS.development,
    slug: "software-development",
    name: "Software development",
    description: "Frontend, backend and other development courses.",
    displayOrder: 4,
    archived: false,
  },
  {
    id: CATEGORY_IDS.communication,
    slug: "communication",
    name: "Communication",
    description: "Spoken English for everyday, academic and professional situations, from beginner to advanced.",
    displayOrder: 5,
    archived: false,
  },
];

const mods = (n: number, items: string[]): SyllabusModule[] =>
  items.map((title, i) => ({ id: uid(n * 10 + i, "b"), title, topics: [] }));

const FEE_NOTE =
  "Online course fees are monthly promotional offer prices and may adjust higher or lower in upcoming months.";

interface Spec {
  n: number;
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  duration: string;
  level?: string;
  price: number | null;
  certificate: string;
  outline: string[];
  status?: Course["status"];
  featured?: boolean;
}

function make(s: Spec): Course {
  const id = uid(s.n, "a");
  return {
    id,
    slug: s.slug,
    previousSlugs: [],
    title: s.title,
    summary: s.summary,
    description: s.description,
    categoryId: s.category,
    status: s.status ?? "published",
    featured: s.featured ?? false,
    displayOrder: s.n,
    level: s.level,
    duration: s.duration,
    deliveryMode: "Online",
    languages: undefined,
    audience: [],
    outcomes: [],
    tools: [],
    certificateInfo: s.certificate,
    faqs: [],
    relatedIds: [],
    priceMode: s.price ? "exact" : "enquire",
    price: s.price,
    originalPrice: null,
    currency: "INR",
    priceNote: s.price ? FEE_NOTE : undefined,
    priceReviewedAt: "2026-12-08",
    modules: mods(s.n, s.outline),
    seo: {},
    createdAt: NOW,
    updatedAt: NOW,
  };
}

const A = CATEGORY_IDS.accounting;
const O = CATEGORY_IDS.office;
const C = CATEGORY_IDS.combined;
const CERT = "Executive Skill Certificate";

const individual: Course[] = [
  make({
    n: 1,
    slug: "tally-prime",
    title: "Tally Prime",
    category: A,
    featured: true,
    summary: "Accounting, voucher entry, Goods and Services Tax integration and reports in Tally Prime, practised on assignments.",
    description:
      "This course teaches accounting work in **Tally Prime**: recording accounting and voucher entries, working with Goods and Services Tax inside Tally, and producing reports and finalisation.\n\nThe course includes practical assignments so you practise on realistic accounting scenarios.",
    duration: "25 hours + 3 hours add-on",
    price: 4999,
    certificate: CERT,
    outline: ["Accounting & voucher entry", "Goods and Services Tax integration", "Reports & finalisation", "Practical assignments"],
  }),
  make({
    n: 2,
    slug: "gst",
    title: "Goods and Services Tax",
    category: A,
    featured: true,
    summary: "Goods and Services Tax concepts and law, registration and returns, with practical filing and reconciliation.",
    description:
      "This course covers **Goods and Services Tax**: the concepts and law behind it, registration and returns (including GSTR-1 and GSTR-3B), and practical filing and reconciliation.",
    duration: "20 hours + 2 hours add-on",
    price: 4799,
    certificate: CERT,
    outline: [
      "Goods and Services Tax concepts & law",
      "Registration & returns",
      "GSTR-1 and GSTR-3B",
      "Practical filing & reconciliation",
    ],
  }),
  make({
    n: 3,
    slug: "income-tax",
    title: "Income Tax",
    category: A,
    summary: "Tax calculation and slabs, Tax Deducted at Source on salary and others, and the Income Tax Return filing process.",
    description:
      "This course covers **Income Tax**: calculating tax and working with slabs, Tax Deducted at Source on salary and other payments, the Income Tax Return filing process, and practical scenarios.",
    duration: "10 hours + 2 hours add-on",
    price: 2999,
    certificate: CERT,
    outline: ["Tax calculation & slabs", "Tax Deducted at Source on salary & others", "Income Tax Return filing process", "Practical scenarios"],
  }),
  make({
    n: 4,
    slug: "tds",
    title: "Tax Deducted at Source",
    category: A,
    summary: "Tax Deducted at Source provisions and rates, challan and return filing, certificates and case studies.",
    description:
      "This course covers **Tax Deducted at Source**: provisions and rates, challan and return filing, Tax Deducted at Source certificates (Form 16 / 16A), and practical case studies.",
    duration: "10 hours + 2 hours add-on",
    price: 2999,
    certificate: CERT,
    outline: [
      "Tax Deducted at Source provisions & rates",
      "Challan & return filing",
      "Tax Deducted at Source certificate (Form 16 / 16A)",
      "Practical case studies",
    ],
  }),
  make({
    n: 5,
    slug: "payroll",
    title: "Payroll",
    category: A,
    summary: "Salary structure, Provident Fund and Employees’ State Insurance compliance, payroll processing, reports and reconciliation.",
    description:
      "This course covers **Payroll**: salary structure and components, Provident Fund, Employees’ State Insurance and other statutory compliance, payroll processing, and reports and reconciliation.",
    duration: "10 hours + 2 hours add-on",
    price: 2999,
    certificate: CERT,
    outline: [
      "Salary structure & components",
      "Provident Fund, Employees’ State Insurance & statutory compliance",
      "Payroll processing",
      "Reports & reconciliation",
    ],
  }),
  make({
    n: 6,
    slug: "microsoft-office",
    title: "Microsoft Office",
    category: O,
    featured: true,
    summary: "Word, Excel and PowerPoint for documents, sheets and presentations, with real-life practice.",
    description:
      "This course covers **Microsoft Word, Excel and PowerPoint**: creating documents, working in sheets, building presentations and using productivity tools, with real-life practice.",
    duration: "60 hours / 3 months",
    price: 7999,
    certificate: "Professional Diploma",
    outline: ["Word, Excel & PowerPoint", "Document, sheet & presentation", "Productivity tools", "Real-life practice"],
  }),
  make({
    n: 7,
    slug: "advanced-excel-fastrack",
    title: "Advanced Excel – Fastrack",
    category: O,
    summary: "Formulas, pivot tables, charts, data analysis, dashboards and Management Information System reports in a 20-hour fast track.",
    description:
      "A fast-track course in **Advanced Excel**: formulas and functions, pivot tables and charts, data analysis and dashboards, and Management Information System reports.",
    duration: "20 hours",
    price: 4899,
    certificate: CERT,
    outline: ["Formulas & functions", "Pivot tables & charts", "Data analysis & dashboard", "Management Information System reports"],
  }),
  make({
    n: 8,
    slug: "vat",
    title: "Value Added Tax",
    category: A,
    status: "draft", // appears only in a promotional brochure, not in the program guide: confirm first
    summary: "Value Added Tax concepts and applicability, computation and returns, filing and compliance.",
    description:
      "This course covers **Value Added Tax**: concepts and applicability, computation and returns, filing and compliance, with real-time examples.",
    duration: "20 hours",
    price: null,
    certificate: CERT,
    outline: [
      "Value Added Tax concepts & applicability",
      "Computation & returns",
      "Filing & compliance",
      "Real-time examples",
    ],
  }),
];

// Courses below come from the institute's content brief. Duration, fees, prerequisites and the exact
// technology stack are NOT stated there, so they are left empty / "enquire" until the academic team confirms.
function fromBrief(n: number, slug: string, title: string, category: string, summary: string, description: string, audience: string[], coverage: string[], outcomes: string[]): Course {
  const c = make({ n, slug, title, category, summary, description, duration: "", price: null, certificate: "", outline: coverage });
  c.duration = undefined;
  c.certificateInfo = undefined;
  c.audience = audience;
  c.outcomes = outcomes;
  return c;
}
individual.push(
  fromBrief(14, "python-full-stack-development", "Python Full Stack Development", CATEGORY_IDS.development,
    "Learn the foundations of building web applications with Python.",
    "Introduces front-end and back-end development concepts and guides learners through web application projects using Python-based technologies.",
    ["Beginners interested in software development", "Students and graduates", "Career switchers"],
    ["Programming fundamentals with Python", "HTML, CSS and JavaScript fundamentals", "Front-end development concepts", "Python web framework concepts", "Database fundamentals and integration", "APIs and application workflows", "Version control and development practices", "Guided full-stack project"],
    ["Understand the stages of web application development", "Write and structure basic Python code", "Connect application components with a database", "Build a guided portfolio project"]),
  fromBrief(15, "java-full-stack-development", "Java Full Stack Development", CATEGORY_IDS.development,
    "Build a foundation in Java-based web application development.",
    "Introduces Java programming and the front-end, back-end and database concepts involved in full-stack application development.",
    ["Students and graduates", "Beginners with suitable computer literacy", "People exploring software development careers"],
    ["Core Java and object-oriented programming", "HTML, CSS and JavaScript fundamentals", "Front-end development concepts", "Java back-end and framework concepts", "Database fundamentals and SQL", "APIs and application workflows", "Version control and development practices", "Guided full-stack project"],
    ["Understand Java programming fundamentals", "Develop basic front-end and back-end components", "Work with databases and application data", "Build a guided portfolio project"]),
  fromBrief(16, "spoken-english", "Spoken English – Beginner to Advanced", CATEGORY_IDS.communication,
    "Build communication skills for everyday, academic and professional situations.",
    "Supports learners at different proficiency levels with confidence, fluency, vocabulary, grammar and practical communication activities tailored to their starting level and goals.",
    ["Beginners and students", "Job seekers and working professionals", "People preparing for interviews or workplace communication"],
    ["Level assessment and learning plan", "Basic grammar and sentence construction", "Vocabulary building and pronunciation", "Listening and comprehension practice", "Everyday conversations and speaking activities", "Professional communication and workplace expressions", "Presentation and group discussion practice", "Interview communication and confidence building"],
    ["Speak with greater clarity and confidence", "Improve listening and conversational ability", "Use English in common workplace situations", "Prepare for interviews and professional interactions"]),
);

const T = individual[0].id;
const G = individual[1].id;
const I = individual[2].id;
const D = individual[3].id;
const P = individual[4].id;
const M = individual[5].id;
const X = individual[6].id;

function combo(n: number, slug: string, title: string, hours: string, level: string, price: number, parts: [string, string][], sub?: string, ids?: string[]): Course {
  const c = make({
    n,
    slug,
    title,
    category: C,
    summary: sub
      ? `${sub}. ${hours} combined program.`
      : `A ${hours} combined program covering ${parts.map((p) => p[0]).join(", ")}.`,
    description: `A combined program that brings together ${parts
      .map((p) => `**${p[0]}**`)
      .join(", ")} in one ${hours} course of study.`,
    duration: hours,
    price,
    certificate: level,
    outline: parts.map((p) => p[0]),
  });
  c.relatedIds = ids ?? [];
  return c;
}

const combos: Course[] = [
  combo(9, "tally-gst", "Tally Prime + Goods and Services Tax", "40 hours", "Professional Diploma", 6999, [["Tally Prime", T], ["Goods and Services Tax", G]], undefined, [T, G]),
  combo(10, "tally-gst-income-tax", "Tally Prime + Goods and Services Tax + Income Tax", "50 hours", "Professional Diploma", 8999, [["Tally Prime", T], ["Goods and Services Tax", G], ["Income Tax", I]], undefined, [T, G, I]),
  combo(11, "tally-gst-income-tax-tds", "Tally Prime + Goods and Services Tax + Income Tax + Tax Deducted at Source", "60 hours", "Professional Diploma", 9999, [["Tally Prime", T], ["Goods and Services Tax", G], ["Income Tax", I], ["Tax Deducted at Source", D]], undefined, [T, G, I, D]),
  combo(12, "corporate-accounting-masterclass", "Complete Corporate Accounting Masterclass", "70 hours", "Advanced Diploma", 11999, [["Tally Prime", T], ["Goods and Services Tax", G], ["Income Tax", I], ["Tax Deducted at Source", D], ["Payroll", P]], "Tally Prime + Goods and Services Tax + Income Tax + Tax Deducted at Source + Payroll", [T, G, I, D, P]),
  combo(13, "executive-office-automation", "Advanced Executive Office Automation", "80 hours", "Advanced Diploma", 9999, [["Microsoft Office", M], ["Advanced Excel", X]], "Microsoft Office + Advanced Excel", [M, X]),
];
combos[3].featured = true;

// Individual courses link to each other where they sit together in the same combined program.
individual[0].relatedIds = [G, I];
individual[1].relatedIds = [T, I];
individual[2].relatedIds = [D, G];
individual[3].relatedIds = [I, P];
individual[4].relatedIds = [D, T];
individual[5].relatedIds = [X];
individual[6].relatedIds = [M];

export const SEED_COURSES: Course[] = [...individual, ...combos];

export const SEED_GENERAL_FAQS: Faqish[] = [
  {
    id: uid(1, "f"),
    question: "How can I enquire about a course?",
    answer:
      "Fill in the enquiry form on the Contact page, or call +91 7397535538 or +91 8939398565, or write to info@skillproinstitute.com. We will get back to you using the contact method you choose.",
    published: true,
  },
  {
    id: uid(2, "f"),
    question: "Are the courses online or in a classroom?",
    answer:
      "Enrolment support is available for online learning, and for upcoming in-person and hybrid batches. Flexible batches are offered online, with one-to-one catch-up support. Ask us about the mode for the course you want.",
    published: true,
  },
  {
    id: uid(3, "f"),
    question: "What are the course fees?",
    answer:
      "The fee for each course is shown on its course page. Online course fees are monthly promotional offer prices and may adjust higher or lower in upcoming months, so please confirm the current fee when you enquire.",
    published: true,
  },
  {
    id: uid(4, "f"),
    question: "Where is the institute located?",
    answer:
      "The registered office is at No. 1 Lakshmi Amman Kovil Street, Opp. to Vallar Temple, Chinnakavanam, Ponneri – 601 204. The location of the Chennai campus will be announced soon.",
    published: true,
  },
  {
    id: uid(5, "f"),
    question: "Is there a certificate for completing a course?",
    answer:
      "Yes. Individual courses carry an Executive Skill Certificate, and Microsoft Office carries a Professional Diploma. Combined programs award a Professional Diploma or Advanced Diploma, as shown on each course page. For online students, a physical Certificate Issuing Ceremony will be held in Chennai; the venue will be announced soon.",
    published: true,
  },
  {
    id: uid(6, "f"),
    question: "What career support do you offer?",
    answer:
      "Career support covers resume preparation, LinkedIn profile guidance and interview grooming, alongside practical, scenario-based accounting training.",
    published: true,
  },
  {
    id: uid(7, "f"),
    question: "Is there a referral discount?",
    answer:
      "Yes. Refer others and earn an assured 5% to 25% discount on course fees, based on the program you enrol in. Ask us for the exact discount for your course.",
    published: true,
  },
];

export const SEED_SETTINGS: SiteSettings = {
  instituteName: "Skill Pro Institute of Technology",
  shortName: "Skill Pro",
  tagline: "Practical accounting, taxation and office skills",
  description:
    "Skill Pro Institute of Technology offers practical, career-focused courses in Tally Prime, Goods and Services Tax, Income Tax, Tax Deducted at Source, Payroll, Microsoft Office and Advanced Excel for students, job seekers and working professionals.",
  phone: "+91 7397535538",
  phoneSecondary: "+91 8939398565",
  whatsapp: "917397535538",
  email: "info@skillproinstitute.com",
  addressLine: "No. 1 Lakshmi Amman Kovil Street, Opp. to Vallar Temple, Chinnakavanam",
  city: "Ponneri",
  state: "Tamil Nadu",
  postalCode: "601204",
  country: "India",
  hours: "",
  mapsUrl: "",
  mapsEmbedUrl: "",
  social: { facebook: "", instagram: "", youtube: "", linkedin: "", x: "" },
  siteUrl: "https://skillproinstitute.com",
  hero: {
    eyebrow: "Accounting · Taxation · Office skills",
    title: "Learn the accounts, tax and office work that employers ask for.",
    summary:
      "Structured, practical programs for students, job seekers and working professionals — with real-world accounting scenarios, certification and career guidance.",
    primaryCta: "Explore courses",
    secondaryCta: "Enquire now",
  },
  whyLearn: {
    title: "What you get with a Skill Pro course",
    items: [
      { id: uid(1, "w"), title: "Practical training", body: "Real-world accounting scenarios and hands-on learning." },
      { id: uid(2, "w"), title: "Certification", body: "Structured course-completion credentials: Executive Skill Certificate, Professional Diploma or Advanced Diploma." },
      { id: uid(3, "w"), title: "Career support", body: "Resume preparation, LinkedIn profile guidance and interview grooming." },
    ],
  },
  learningApproach: {
    title: "How the training works",
    body:
      "Learning is built around real-world ledger and scenario-based practice rather than theory alone.\n\nBatches are flexible and offered online, with one-to-one catch-up support. In-person and hybrid batches are planned.",
  },
  announcement: { text: "", show: false },
  about: {
    intro:
      "Skill Pro Institute of Technology provides job-relevant training in accounting, taxation and office skills through structured, practical programs designed for students, job seekers and working professionals.",
    mission: "",
    history: "",
    facilities: "",
  },
  footerText: "Flexible learning · Practical skills · Professional credentials",
  seo: {
    title: "Skill Pro Institute of Technology — Accounting, Taxation & Office Courses",
    description:
      "Practical, career-focused courses in Tally Prime, Goods and Services Tax, Income Tax, Tax Deducted at Source, Payroll, Microsoft Office and Advanced Excel. Online batches, certification and career guidance.",
  },
  enquiryNotice: "We use these details only to reply to your enquiry.",
  retentionContact: "info@skillproinstitute.com",
};
