import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton, ActionForm, Field, Hidden, Modal } from "@/components/form";
import { Empty, PageHeader } from "@/components/ui";
import { ResourceForm } from "@/components/admin/lesson-form";
import { FormSection } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { canManageCourse, isUuid } from "@/lib/access";
import { outline } from "@/lib/learning";
import { requireStaff } from "@/lib/session";

export default async function CourseContentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff("content");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const course = await db.one<{ id: string; title: string; slug: string }>("select id, title, slug from courses where id = $1", [id]);
  if (!course) notFound();
  if (!(await canManageCourse(user, id))) redirect("/admin?denied=1");
  const modules = await outline(id, { includeDrafts: true });
  const resources = await db.query("select * from resources where course_id = $1 and lesson_id is null order by created_at", [id]);

  return (
    <>
      <PageHeader title={`${course.title} · Content`} description="Modules contain chapters, and chapters contain lessons." back={{ href: `/admin/courses/${id}`, label: "Course" }} />

      <FormSection title="Add module">
        <ActionForm action="admin.module.save" submit="Add module" reset className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Hidden name="course_id" value={id} />
          <Field label="Title" name="title" required />
          <Field label="Description" name="description" />
        </ActionForm>
      </FormSection>

      <div className="mt-5 space-y-5">
        {modules.length === 0 && <div className="card"><Empty title="No modules yet">Add a module, then chapters and lessons.</Empty></div>}
        {modules.map((m) => (
          <section key={m.id} className="panel space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="panel-title">{m.title}</h2>
                {m.description && <p className="text-sm text-muted">{m.description}</p>}
              </div>
              <div className="flex flex-wrap gap-1">
                <Modal trigger="Edit" title="Edit module" className="btn btn-quiet btn-sm">
            <ActionForm action="admin.module.save" submit="Rename module" className="space-y-4">
              <Hidden name="id" value={m.id} />
              <Hidden name="course_id" value={id} />
              <Field label="Title" name="title" defaultValue={m.title} required />
              <Field label="Description" name="description" defaultValue={m.description} />
            </ActionForm>
                </Modal>
                <ActionButton action="admin.module.move" data={{ id: m.id, direction: "up" }}>Up</ActionButton>
                <ActionButton action="admin.module.move" data={{ id: m.id, direction: "down" }}>Down</ActionButton>
                <ActionButton action="admin.module.delete" data={{ id: m.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this module and all of its chapters and lessons?">Delete</ActionButton>
              </div>
            </div>

            {m.chapters.map((ch) => (
              <div key={ch.id} className="rounded-lg border border-line p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-navy">{ch.title}</h3>
                  <div className="flex flex-wrap gap-1">
                    <Modal trigger="Edit" title="Edit chapter" className="btn btn-quiet btn-sm">
                <ActionForm action="admin.chapter.save" submit="Rename" className="space-y-4">
                  <Hidden name="id" value={ch.id} />
                  <Hidden name="module_id" value={m.id} />
                  <Field label="Chapter title" name="title" defaultValue={ch.title} required />
                </ActionForm>
                    </Modal>
                    <ActionButton action="admin.chapter.move" data={{ id: ch.id, direction: "up" }}>Up</ActionButton>
                    <ActionButton action="admin.chapter.move" data={{ id: ch.id, direction: "down" }}>Down</ActionButton>
                    <ActionButton action="admin.chapter.delete" data={{ id: ch.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this chapter and its lessons?">Delete</ActionButton>
                  </div>
                </div>
                {ch.lessons.length === 0 ? <p className="text-sm text-muted">No lessons in this chapter.</p> : (
                  <ul className="divide-y divide-line">
                    {ch.lessons.map((l) => (
                      <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <div>
                          <Link href={`/admin/courses/${id}/lessons/${l.id}`} className="font-medium text-navy hover:text-teal-dark">{l.title}</Link>
                          <p className="text-xs text-muted">{l.published ? "Published" : "Draft"}{l.is_preview ? " · Preview" : ""}{l.has_video ? " · Video" : ""}</p>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <ActionButton action="admin.lesson.move" data={{ id: l.id, direction: "up" }}>Up</ActionButton>
                          <ActionButton action="admin.lesson.move" data={{ id: l.id, direction: "down" }}>Down</ActionButton>
                          <Link href={`/admin/courses/${id}/lessons/${l.id}`} className="btn btn-outline btn-sm">Edit</Link>
                          <Link href={`/learn/${course.slug}/${l.id}`} className="btn btn-quiet btn-sm">Preview</Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3">
                  <ActionForm action="admin.lesson.save" submit="Add lesson" submitClass="btn btn-outline" className="flex flex-wrap items-end gap-3">
                    <Hidden name="chapter_id" value={ch.id} />
                    <Hidden name="published" value="true" />
                    <Hidden name="duration_minutes" value="0" />
                    <Hidden name="video_provider" value="none" />
                    <Field label="New lesson title" name="title" required wrap="min-w-56 flex-1" />
                  </ActionForm>
                </div>
              </div>
            ))}

            <ActionForm action="admin.chapter.save" submit="Add chapter" submitClass="btn btn-outline" reset className="flex flex-wrap items-end gap-3">
              <Hidden name="module_id" value={m.id} />
              <Field label="New chapter" name="title" required wrap="min-w-56 flex-1" />
            </ActionForm>
          </section>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <FormSection title="Course resources" description="Files and reading links available to enrolled students.">
          {resources.length === 0 ? <p className="text-sm text-muted">No course-level resources yet.</p> : (
            <ul className="space-y-2 text-sm">
              {resources.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3">
                  <span>{r.title} · {r.kind}{r.downloadable ? "" : " · view only"}</span>
                  <ActionButton action="admin.resource.delete" data={{ id: r.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this resource?">Delete</ActionButton>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
        <FormSection title="Add course resource">
          <ResourceForm courseId={id} />
        </FormSection>
      </div>
    </>
  );
}
