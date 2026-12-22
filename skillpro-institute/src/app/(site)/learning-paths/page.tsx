import Link from "next/link";
import { getPublicCourses } from "@/lib/data";
import { PathCards } from "@/components/site/PathCards";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Learning paths",
  description: "See how Skill Pro courses build on each other, level by level, from Tally Prime to taxation, office skills and software development.",
  path: "/learning-paths",
});

export default async function LearningPathsPage() {
  const courses = (await getPublicCourses()).filter((c) => c.status === "published");
  return (
    <div className="wrap section">
      <p className="folio">Learning paths</p>
      <h1 className="max-w-[22ch]">Explore our core modules, level by level</h1>
      <p className="mt-4 max-w-[60ch] text-lg">Each path follows the order our combined programs teach the subjects. Start at Level 1, or join a combined program to cover the whole path.</p>
      <div className="mt-10"><PathCards courses={courses} /></div>
      <p className="mt-12"><Link href="/course-finder" className="btn btn-secondary">Not sure where to start? Find my course</Link></p>
    </div>
  );
}
