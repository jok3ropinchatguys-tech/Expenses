import { getRepo } from "@/lib/data";
import { requireAdmin } from "@/lib/auth/session";
import { CourseEditor } from "@/components/admin/CourseEditor";

export const metadata = { title: "New course" };

export default async function NewCourse() {
  await requireAdmin();
  const repo = getRepo();
  const [cats, courses] = await Promise.all([repo.listCategories(), repo.listCourses()]);
  return (
    <div className="max-w-5xl">
      <h1 className="!text-3xl">Add course</h1>
      <CourseEditor initial={null} categories={cats.filter((c) => !c.archived)} others={courses.map((c) => ({ id: c.id, title: c.title }))} urls={{}} nextOrder={courses.length + 1} />
    </div>
  );
}
