import type { MetadataRoute } from "next";
import { getPublicCategories, getPublicCourses } from "@/lib/data";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, cats] = await Promise.all([getPublicCourses(), getPublicCategories()]);
  const fixed = ["/", "/about", "/courses", "/contact", "/course-finder", "/batches", "/learning-paths", "/dashboard", "/demo-class", "/faq", "/privacy-policy", "/terms"].map((p) => ({ url: absoluteUrl(p) }));
  return [
    ...fixed,
    ...cats.map((c) => ({ url: absoluteUrl(`/categories/${c.slug}`) })),
    ...courses
      .filter((c) => c.status === "published" && !c.seo.noindex)
      .map((c) => ({ url: absoluteUrl(`/courses/${c.slug}`), lastModified: new Date(c.updatedAt) })),
  ];
}
