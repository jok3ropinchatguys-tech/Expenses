export type Motif = "tally" | "gst" | "income-tax" | "tds" | "payroll" | "office" | "excel" | "stack";

/** Picks the 3D motif for a course from its slug. Bundles and unknown courses get the syllabus stack. */
export function motifFor(slug: string): Motif {
  const s = slug.toLowerCase();
  if (/(masterclass|automation|diploma)/.test(s) || /^tally-(gst|plus)/.test(s) || s.split("-").filter((w) => ["tally", "gst", "tds", "payroll", "excel", "office"].includes(w)).length > 1) return "stack";
  if (s.includes("tally")) return "tally";
  if (s.includes("gst") || s.includes("vat")) return "gst";
  if (s.includes("income")) return "income-tax";
  if (s.includes("tds")) return "tds";
  if (s.includes("payroll")) return "payroll";
  if (s.includes("excel")) return "excel";
  if (s.includes("office")) return "office";
  return "stack";
}
