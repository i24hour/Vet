import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm, Field, Hidden, Select, TextArea } from "@/components/form";
import { Empty, PageHeader, Progress, Status } from "@/components/ui";
import { FormSection, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { myCourses, performance } from "@/lib/learning";
import { date, dateTime, label, money, validity } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("students");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const student = await db.one<{
    id: string; full_name: string; email: string; mobile: string; role: string; status: string;
    college: string; qualification: string; interest: string; email_verified_at: Date | null; created_at: Date;
  }>(
    "select id, full_name, email, mobile, role, status, college, qualification, interest, email_verified_at, created_at from users where id = $1",
    [id],
  );
  if (!student) notFound();
  if (student.role !== "student") {
    return (
      <>
        <PageHeader title={student.full_name} back={{ href: "/admin/students", label: "Students" }} />
        <p className="text-sm text-muted">This is a staff account. Manage staff from the Staff page.</p>
      </>
    );
  }
  const [courses, payments, perf, catalogue] = await Promise.all([
    myCourses(id),
    db.query("select * from orders where user_id = $1 order by created_at desc", [id]),
    performance(id),
    db.query<{ id: string; title: string }>("select id, title from courses where merged_into is null and status <> 'archived' order by title"),
  ]);

  return (
    <>
      <PageHeader title={student.full_name} description={student.email} back={{ href: "/admin/students", label: "Students" }} />
      <div className="mb-5 flex flex-wrap gap-2">
        {student.status === "active"
          ? <ActionButton action="admin.student.suspend" data={{ id }} className="btn btn-danger-quiet btn-sm" confirm="Suspend this student and sign them out of every device?">Suspend</ActionButton>
          : <ActionButton action="admin.student.reactivate" data={{ id }} className="btn btn-primary btn-sm">Reactivate</ActionButton>}
        {!student.email_verified_at && <ActionButton action="admin.student.verifyEmail" data={{ id }} className="btn btn-quiet btn-sm">Mark email verified</ActionButton>}
        <ActionButton action="admin.student.resetPassword" data={{ id }} className="btn btn-quiet btn-sm" confirm="Send a password reset email?">Send password reset</ActionButton>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <FormSection title="Profile">
          <dl className="space-y-2 text-sm">
            <div><dt className="text-muted">Mobile</dt><dd>{student.mobile || "—"}</dd></div>
            <div><dt className="text-muted">College</dt><dd>{student.college || "—"}</dd></div>
            <div><dt className="text-muted">Qualification</dt><dd>{student.qualification || "—"}</dd></div>
            <div><dt className="text-muted">Interest</dt><dd>{student.interest || "—"}</dd></div>
            <div><dt className="text-muted">Status</dt><dd><Status value={student.status} /></dd></div>
            <div><dt className="text-muted">Email</dt><dd>{student.email_verified_at ? `Verified ${date(student.email_verified_at)}` : "Not verified"}</dd></div>
            <div><dt className="text-muted">Joined</dt><dd>{dateTime(student.created_at)}</dd></div>
          </dl>
        </FormSection>
        <div className="lg:col-span-2">
          <FormSection title="Grant enrolment" description="Creates or reactivates a manual enrolment and notifies the student.">
            <ActionForm action="admin.student.enrol" submit="Grant enrolment" className="grid gap-4 sm:grid-cols-2">
              <Hidden name="user_id" value={id} />
              <Select label="Course" name="course_id" required placeholder="Choose a course" options={catalogue.map((c) => ({ value: c.id, label: c.title }))} />
              <Field label="Validity (days)" name="days" type="number" min={1} hint="Leave blank to use the course validity." />
              <TextArea label="Note" name="note" wrap="sm:col-span-2" rows={2} />
            </ActionForm>
          </FormSection>
        </div>
      </div>

      <section className="mt-5">
        <h2 className="panel-title mb-3">Enrolments</h2>
        {courses.length === 0 ? <div className="card"><Empty title="No enrolments">Grant access to a course above.</Empty></div> : (
          <div className="space-y-3">
            {courses.map((c) => (
              <div key={c.enrolment_id} className="panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link href={`/admin/courses/${c.id}`} className="font-medium text-navy hover:text-teal-dark">{c.title}</Link>
                    <p className="text-xs text-muted">{label(c.source)} · {c.active ? "Active" : label(c.enrolment_status)} · {c.expires_at ? `until ${date(c.expires_at)}` : validity(null)}</p>
                  </div>
                  <Status value={c.enrolment_status} />
                </div>
                <div className="mt-3"><Progress value={c.progress} /><p className="mt-1 text-xs text-muted">{c.completed_lessons}/{c.total_lessons} lessons · {c.progress}%</p></div>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <ActionForm action="admin.student.extend" submit="Extend" className="flex flex-wrap items-end gap-2">
                    <Hidden name="user_id" value={id} />
                    <Hidden name="course_id" value={c.id} />
                    <Field label="Days" name="days" type="number" min={1} defaultValue={30} wrap="w-28" />
                  </ActionForm>
                  {c.enrolment_status === "active"
                    ? <ActionButton action="admin.student.revoke" data={{ user_id: id, course_id: c.id }} className="btn btn-danger-quiet btn-sm" confirm="Revoke access to this course?">Revoke</ActionButton>
                    : <ActionButton action="admin.student.restore" data={{ user_id: id, course_id: c.id }} className="btn btn-quiet btn-sm">Restore</ActionButton>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-5">
        <h2 className="panel-title mb-3">Payments</h2>
        {payments.length === 0 ? <div className="card"><Empty title="No payments">Orders placed by this student will appear here.</Empty></div> : (
          <TableCard>
            <table className="table">
              <thead><tr><th>Course</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>{payments.map((p) => (
                <tr key={p.id}><td><Link href={`/admin/payments/${p.id}`} className="link">{p.course_title}</Link></td><td>{money(p.amount_paise)}</td><td><Status value={p.status} /></td><td>{dateTime(p.created_at)}</td></tr>
              ))}</tbody>
            </table>
          </TableCard>
        )}
      </section>

      <section className="mt-5">
        <h2 className="panel-title mb-3">Test performance</h2>
        {perf.attempts.length === 0 ? <div className="card"><Empty title="No submitted tests">Results appear after the student submits a test.</Empty></div> : (
          <>
            <p className="mb-3 text-sm text-muted">Average {perf.average}% · Best {perf.best}% · Accuracy {perf.accuracy}%</p>
            <TableCard>
              <table className="table">
                <thead><tr><th>Test</th><th>Score</th><th>Submitted</th></tr></thead>
                <tbody>{perf.attempts.map((a) => (
                  <tr key={a.id}><td>{a.title}</td><td>{a.score}/{a.max_score} ({a.pct}%)</td><td>{dateTime(a.submitted_at)}</td></tr>
                ))}</tbody>
              </table>
            </TableCard>
          </>
        )}
      </section>
    </>
  );
}
