export interface Batch {
  date: string; // ISO yyyy-mm-dd
  course: string; // free text: course name or "All courses"
  timing: string;
  seats: number | null; // seats left, only when the institute entered it
}

/**
 * Admin enters one batch per line: `2026-01-12 | Tally Prime | Weekdays 7–8 pm | 6`
 * Only date and course are required. The fourth part (seats left) is optional.
 */
export function parseBatches(text: string, now = new Date()): Batch[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return text
    .split(/\r?\n/)
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p[0] ?? "") && p[1])
    .map((p) => ({ date: p[0], course: p[1], timing: p[2] ?? "", seats: /^\d+$/.test(p[3] ?? "") ? Number(p[3]) : null }))
    .filter((b) => new Date(b.date + "T00:00:00").getTime() >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}
