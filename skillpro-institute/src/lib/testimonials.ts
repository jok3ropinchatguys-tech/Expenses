export interface Testimonial { id: number; quote: string; by: string; role: string }

/**
 * Real student reviews go here (with the student's permission). While this list is empty the
 * homepage hides the reviews section in production. Never add invented reviews.
 */
export const TESTIMONIALS: Testimonial[] = [];

/** Layout-only placeholders, shown ONLY in the static design preview, clearly labelled as samples. */
export const SAMPLE_TESTIMONIALS: Testimonial[] = Array.from({ length: 7 }, (_, i) => ({
  id: i,
  quote: "Sample layout — a real student review will appear here.",
  by: "Student name",
  role: "Course, batch",
}));
