import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { TestForm } from "@/components/admin/test-form";
import { ImportQuestions, QuestionForm } from "@/components/admin/question-form";
import { FormSection } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { canManageCourse, isUuid } from "@/lib/access";
import { toLocalInput } from "@/lib/format";
import { courseChoices } from "@/lib/admin/guard";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";

export default async function TestEditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff("content");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const test = await db.one<{
    id: string; course_id: string | null; lesson_id: string | null; title: string; description: string; kind: string; subject: string;
    duration_minutes: number; marks_correct: number; negative_marks: number; shuffle_questions: boolean; shuffle_options: boolean;
    max_attempts: number; review_mode: string; available_from: Date | null; available_until: Date | null; published: boolean;
  }>("select * from tests where id = $1", [id]);
  if (!test) notFound();
  if (test.course_id == null) {
    if (!can(user.role, "courses")) redirect("/admin?denied=1");
  } else if (!(await canManageCourse(user, test.course_id))) redirect("/admin?denied=1");

  const courses = await courseChoices(user);
  const lessons = courses.length
    ? await db.query<{ id: string; title: string; course_id: string }>(
      `select l.id, l.title, m.course_id from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id
       where m.course_id = any($1::uuid[]) order by l.title`,
      [courses.map((c) => c.id)],
    )
    : [];
  const questions = await db.query<{
    id: string; prompt: string; options: string[]; correct_index: number; explanation: string; subject: string;
    marks: number | null; negative_marks: number | null; lock_options: boolean;
  }>("select * from questions where test_id = $1 order by position, id", [id]);

  return (
    <>
      <PageHeader
        title={test.title}
        description={<Status value={test.published ? "published" : "draft"} />}
        back={{ href: "/admin/tests", label: "Tests" }}
        actions={
          <>
            <Link href={`/admin/tests/${id}/results`} className="btn btn-outline">Results</Link>
            {test.published
              ? <ActionButton action="admin.test.unpublish" data={{ id }} className="btn btn-quiet">Unpublish</ActionButton>
              : <ActionButton action="admin.test.publish" data={{ id }} className="btn btn-primary">Publish</ActionButton>}
            <ActionButton action="admin.test.duplicate" data={{ id }} className="btn btn-quiet">Duplicate</ActionButton>
            <ActionButton action="admin.test.delete" data={{ id }} className="btn btn-danger-quiet" confirm="Delete this test? This is only allowed when nobody has attempted it.">Delete</ActionButton>
          </>
        }
      />
      <TestForm
        courses={courses}
        lessons={lessons}
        allowAcademyWide={can(user.role, "courses")}
        test={{ ...test, available_from: toLocalInput(test.available_from), available_until: toLocalInput(test.available_until) }}
      />

      <div className="mt-7 space-y-5">
        <h2 className="text-xl font-semibold">Questions</h2>
        {questions.length === 0 && <div className="card"><Empty title="No questions yet">Add a question or import a batch below.</Empty></div>}
        {questions.map((q, i) => (
          <FormSection key={q.id} title={`Question ${i + 1}`}>
            <div className="mb-3 flex flex-wrap gap-1">
              <ActionButton action="admin.question.move" data={{ id: q.id, direction: "up" }}>Up</ActionButton>
              <ActionButton action="admin.question.move" data={{ id: q.id, direction: "down" }}>Down</ActionButton>
              <ActionButton action="admin.question.delete" data={{ id: q.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this question?">Delete</ActionButton>
            </div>
            <QuestionForm testId={id} question={{ ...q, options: q.options as string[] }} />
          </FormSection>
        ))}
        <FormSection title="Add question">
          <QuestionForm testId={id} />
        </FormSection>
        <FormSection title="Bulk import" description="Paste CSV or the simple text format. Each question needs at least four options.">
          <ImportQuestions testId={id} />
        </FormSection>
      </div>
    </>
  );
}
