import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { LessonForm, ResourceForm } from "@/components/admin/lesson-form";
import { FormSection } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { canManageCourse, isUuid } from "@/lib/access";
import { requireStaff } from "@/lib/session";

export default async function LessonEditorPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const user = await requireStaff("content");
  const { id, lessonId } = await params;
  if (!isUuid(id) || !isUuid(lessonId)) notFound();
  if (!(await canManageCourse(user, id))) redirect("/admin?denied=1");
  const lesson = await db.one<{
    id: string; chapter_id: string; title: string; summary: string; body: string; practice: string; duration_minutes: number;
    is_preview: boolean; published: boolean; video_provider: string; video_ref: string; video_low_ref: string;
    slug: string; course_title: string; course_id: string;
  }>(
    `select l.*, c.slug, c.title as course_title, m.course_id
     from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id join courses c on c.id = m.course_id
     where l.id = $1`,
    [lessonId],
  );
  if (!lesson || lesson.course_id !== id) notFound();
  const resources = await db.query("select * from resources where lesson_id = $1 order by created_at", [lessonId]);

  return (
    <>
      <PageHeader
        title={lesson.title}
        description={lesson.course_title}
        back={{ href: `/admin/courses/${id}/content`, label: "Course content" }}
        actions={
          <>
            <Link href={`/learn/${lesson.slug}/${lessonId}`} className="btn btn-outline">Preview lesson</Link>
            <ActionButton action="admin.lesson.delete" data={{ id: lessonId }} className="btn btn-danger-quiet" confirm="Delete this lesson?">Delete lesson</ActionButton>
          </>
        }
      />
      <LessonForm chapterId={lesson.chapter_id} lesson={lesson} />
      {lesson.body && (
        <div className="mt-5">
          <FormSection title="Body preview">
            <Markdown text={lesson.body} />
          </FormSection>
        </div>
      )}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <FormSection title="Lesson resources">
          {resources.length === 0 ? <p className="text-sm text-muted">No resources attached to this lesson.</p> : (
            <ul className="space-y-2 text-sm">
              {resources.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3">
                  <span>{r.title} · {r.kind}</span>
                  <ActionButton action="admin.resource.delete" data={{ id: r.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this resource?">Delete</ActionButton>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
        <FormSection title="Add lesson resource">
          <ResourceForm courseId={id} lessonId={lessonId} />
        </FormSection>
      </div>
    </>
  );
}
