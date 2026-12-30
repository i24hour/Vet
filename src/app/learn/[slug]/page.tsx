import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { followCourseSlug } from "@/components/student/data";
import { Empty, PageHeader } from "@/components/ui";
import { canAccessCourse, canManageCourse, hasEnrolment } from "@/lib/access";
import { flatLessons, myCourses, outline } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function LearnIndexPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/learn/${slug}`);
  const course = await followCourseSlug(slug);
  if (!course) notFound();
  if (course.slug !== slug) redirect(`/learn/${course.slug}`);

  const staff = await canManageCourse(user, course.id);
  const enrolled = await canAccessCourse(user, course.id);
  if (course.status !== "published" && !staff && !(await hasEnrolment(user.id, course.id))) notFound();
  const modules = await outline(course.id, { userId: user.id, includeDrafts: staff });
  const lessons = flatLessons(modules);

  if (!lessons.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <PageHeader title={course.title} back={{ href: "/dashboard/courses", label: "My courses" }} />
        <div className="card"><Empty title="No lessons yet">Lessons will appear here when they are published for this course.</Empty></div>
      </div>
    );
  }

  if (enrolled) {
    const mine = (await myCourses(user.id)).find((c) => c.id === course.id);
    const last = mine?.last_lesson_id ? lessons.find((l) => l.id === mine.last_lesson_id) : undefined;
    const next = last ?? lessons.find((l) => !l.completed) ?? lessons[0];
    redirect(`/learn/${course.slug}/${next.id}`);
  }

  const preview = course.status === "published" ? lessons.find((l) => l.is_preview) : undefined;
  if (preview) redirect(`/learn/${course.slug}/${preview.id}`);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
      <PageHeader title={course.title} back={{ href: `/courses/${course.slug}`, label: "Course details" }} />
      <div className="card">
        <Empty title="Enrol to start learning" action={<Link href={`/checkout/${course.slug}`} className="btn btn-primary">Enrol now</Link>}>
          This course does not have a free preview lesson. Enrol to open the lectures and study material.
        </Empty>
      </div>
    </div>
  );
}
