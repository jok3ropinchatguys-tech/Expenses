import type { Motif } from "./motif";

export type Tool = { name: string; file: string };

const T = {
  tally: { name: "Tally Prime", file: "tally" },
  excel: { name: "Microsoft Excel", file: "excel" },
  word: { name: "Microsoft Word", file: "word" },
  powerpoint: { name: "Microsoft PowerPoint", file: "powerpoint" },
  gst: { name: "Goods and Services Tax Portal", file: "gst" },
  it: { name: "Income Tax e-Filing Portal", file: "income-tax" },
  tds: { name: "Tax Deducted at Source Portal (TRACES)", file: "traces" },
  python: { name: "Python", file: "python" },
  java: { name: "Java", file: "java" },
  html: { name: "HTML5", file: "html5" },
  css: { name: "CSS3", file: "css3" },
  js: { name: "JavaScript", file: "javascript" },
} satisfies Record<string, Tool>;

/**
 * Software each course teaches, by course slug. Only what the course content states is listed:
 * no framework logos (the framework is not confirmed) and none for courses whose tools are unconfirmed.
 * Government portals have no logo file on purpose (government marks need permission), so they show as text chips.
 */
const BY_SLUG: Record<string, Tool[]> = {
  "tally-prime": [T.tally],
  gst: [T.gst, T.tally],
  "income-tax": [T.it],
  tds: [T.tds, T.tally],
  "microsoft-office": [T.word, T.excel, T.powerpoint],
  "advanced-excel-fastrack": [T.excel],
  "python-full-stack-development": [T.python, T.html, T.css, T.js],
  "java-full-stack-development": [T.java, T.html, T.css, T.js],
  "tally-gst": [T.tally, T.gst],
  "tally-gst-income-tax": [T.tally, T.gst, T.it],
  "tally-gst-income-tax-tds": [T.tally, T.gst, T.it, T.tds],
  "corporate-accounting-masterclass": [T.tally, T.gst, T.it, T.tds],
  "executive-office-automation": [T.word, T.excel, T.powerpoint],
};

export const toolsForCourse = (slug: string, _m?: Motif): Tool[] => BY_SLUG[slug] ?? [];
