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
} satisfies Record<string, Tool>;

/** Software/portals each course teaches. Names only; logo files are optional (public/logos/<file>.svg|png). */
export const toolsFor = (m: Motif): Tool[] =>
  ({
    tally: [T.tally],
    gst: [T.gst, T.tally],
    "income-tax": [T.it],
    tds: [T.tds, T.tally],
    payroll: [T.excel, T.tally],
    office: [T.word, T.excel, T.powerpoint],
    excel: [T.excel],
    stack: [T.tally, T.excel, T.gst],
  })[m];
