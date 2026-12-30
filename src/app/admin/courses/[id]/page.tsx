import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/form";
import { Alert, PageHeader, Status } from "@/components/ui";
import { CourseForm, FacultyAssign, MergeCourse } from "@/components/admin/course-form";
import { FormSection } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { canManageCourse, isUuid } from "@/lib/access";
import { enrolmentOpen } from "@/lib/payments";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";
import { money, validity } from "@/lib/format";
import type { CourseFormValues } from "@/components/admin/course-form";

export default async function CourseEditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff("content");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const course = await db.one<CourseFormValues & {
    id: string; status: string; merged_into: string | null;
  }>("select * from courses where id = $1", [id]);
  if (!course) notFound();
  if (!(await canManageCourse(user, course.id))) redirect("/admin?denied=1");

  const faculty = can(user.role, "courses")
    ? await db.query<{ id: string; full_name: string; email: string }>("select id, full_name, email from users where role = 'faculty' and status = 'active' order by full_name")
    : [];
  const assigned = (await db.query<{ user_id: string }>("select user_id from course_faculty where course_id = $1", [id])).map((r) => r.user_id);
  const others = can(user.role, "courses")
    ? await db.query<{ id: string; title: string }>("select id, title from courses where merged_into is null and id <> $1 order by title", [id])
    : [];
  const used = await db.one<{ n: number }>("select (select count(*) from enrolments where course_id = $1) + (select count(*) from orders where course_id = $1) as n", [id]);

  return (
    <>
      <PageHeader
        title={course.title}
        description={<>Status: <Status value={course.status} /> · {enrolmentOpen(course) ? "Enrolment is open" : "Enrolment is closed"} · {validity(course.validity_days)}</>}
        back={{ href: "/admin/courses", label: "Courses" }}
        actions={
          <>
            <Link href={`/admin/courses/${id}/content`} className="btn btn-outline">Manage content</Link>
            <Link href={`/courses/${course.slug}`} className="btn btn-quiet">View public page</Link>
          </>
        }
      />
      {course.merged_into && <div className="mb-5"><Alert tone="warn">This course was merged into another course and is archived.</Alert></div>}

      {can(user.role, "courses") && !course.merged_into && (
        <div className="mb-5 flex flex-wrap gap-2">
          {course.status !== "published" && <ActionButton action="admin.course.publish" data={{ id }} className="btn btn-primary btn-sm">Publish</ActionButton>}
          {course.status === "published" && <ActionButton action="admin.course.unpublish" data={{ id }} className="btn btn-quiet btn-sm" confirm="Unpublish this course? Students will no longer see it in the catalogue.">Unpublish</ActionButton>}
          {course.status !== "archived" && <ActionButton action="admin.course.archive" data={{ id }} className="btn btn-quiet btn-sm" confirm="Archive this course?">Archive</ActionButton>}
          {course.status === "published" && !(course.price_confirmed && course.syllabus_verified) && (
            <ActionButton action="admin.course.openEnrolment" data={{ id }} className="btn btn-gold btn-sm" confirm="Confirm the price and syllabus, and open enrolment?">Confirm price & open enrolment</ActionButton>
          )}
          {Number(used?.n) === 0
            ? <ActionButton action="admin.course.delete" data={{ id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this course permanently?">Delete</ActionButton>
            : <span className="self-center text-xs text-muted">This course has enrolments or orders, so it can only be archived.</span>}
        </div>
      )}

      {can(user.role, "courses") && !course.merged_into ? (
        <CourseForm course={course} />
      ) : (
        <FormSection title="Course summary">
          <p className="text-sm text-muted">{course.short_description || "No short description."}</p>
          <p className="text-sm">Price: {money(course.price_paise)} · {course.price_confirmed ? "Price confirmed" : "Price not confirmed"} · {course.syllabus_verified ? "Syllabus verified" : "Syllabus not verified"}</p>
        </FormSection>
      )}

      {can(user.role, "courses") && !course.merged_into && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <FormSection title="Assigned faculty" description="Faculty can manage content, tests and live classes for this course.">
            <FacultyAssign courseId={id} faculty={faculty} selected={assigned} />
          </FormSection>
          <FormSection title="Merge a duplicate" description="Moves enrolments, orders, modules, tests and related records into the surviving course. This course is then archived.">
            <MergeCourse sourceId={id} courses={others} />
          </FormSection>
        </div>
      )}
    </>
  );
}
