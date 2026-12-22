import { getPublicCourses, getSettings } from "@/lib/data";
import { parseBatches } from "@/lib/batches";
import { StudentDashboard } from "@/components/site/StudentDashboard";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({ title: "My dashboard", description: "Plan your learning at Skill Pro: save courses, tick topics, see batch dates and message the institute.", path: "/dashboard" });

export default async function DashboardPage() {
  const [s, all] = await Promise.all([getSettings(), getPublicCourses()]);
  const courses = all.filter((c) => c.status === "published").map((c) => ({ slug: c.slug, title: c.title, duration: c.duration, modules: c.modules.map((m) => m.title) }));
  return (
    <div className="wrap section">
      <StudentDashboard courses={courses} batches={parseBatches(s.batches ?? "")} whatsapp={s.whatsapp} />
    </div>
  );
}
