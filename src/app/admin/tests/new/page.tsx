import { PageHeader } from "@/components/ui";
import { TestForm } from "@/components/admin/test-form";
import { db } from "@/lib/db";
import { courseChoices } from "@/lib/admin/guard";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";

export default async function NewTestPage() {
  const user = await requireStaff("content");
  const courses = await courseChoices(user);
  const lessons = courses.length
    ? await db.query<{ id: string; title: string; course_id: string }>(
      `select l.id, l.title, m.course_id from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id
       where m.course_id = any($1::uuid[]) order by l.title`,
      [courses.map((c) => c.id)],
    )
    : [];
  return (
    <>
      <PageHeader title="New test" back={{ href: "/admin/tests", label: "Tests" }} />
      <TestForm courses={courses} lessons={lessons} allowAcademyWide={can(user.role, "courses")} />
    </>
  );
}
