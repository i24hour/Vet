import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/form";
import { availabilityCopy } from "@/components/student/copy";
import { testForStudent } from "@/components/student/data";
import { Alert, Badge, Empty, PageHeader } from "@/components/ui";
import { percent } from "@/lib/exams";
import { dateTime, duration, label } from "@/lib/format";
import { requireUser } from "@/lib/session";

export default async function TestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/tests/${id}`);
  const data = await testForStudent(user, id);
  if (!data) notFound();
  const { test, attempts, state } = data;
  const open = attempts.find((a) => !a.submitted_at);
  const done = attempts.filter((a) => a.submitted_at);
  const remaining = test.max_attempts > 0 ? Math.max(0, test.max_attempts - done.length) : null;
  const canStart = !!open || (state === "open" && (remaining === null || remaining > 0) && test.question_count > 0);

  return (
    <div className="space-y-8">
      <PageHeader title={test.title} description={test.course_title ?? "Academy test"} back={{ href: "/dashboard/tests", label: "All tests" }} />
      <div className="flex flex-wrap gap-2">
        <Badge>{label(test.kind)}</Badge>
        <Badge tone={state === "open" ? "green" : state === "upcoming" ? "amber" : "gray"}>{availabilityCopy(state)}</Badge>
        {test.subject && <Badge tone="teal">{test.subject}</Badge>}
      </div>

      {test.description && <p className="max-w-3xl text-slate">{test.description}</p>}

      <section className="panel">
        <h2 className="panel-title">Instructions</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate">
          <li>The timer starts when you begin and continues if you leave the page.</li>
          <li>You can mark questions for review and change answers until you submit.</li>
          <li>The test submits automatically when the time ends.</li>
          <li>Answer keys are not shown until the review policy for this test allows it.</li>
        </ul>
      </section>

      <section className="panel">
        <h2 className="panel-title">Marking scheme</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div><dt className="text-muted">Duration</dt><dd className="font-medium text-navy">{test.duration_minutes} minutes</dd></div>
          <div><dt className="text-muted">Questions</dt><dd className="font-medium text-navy">{test.question_count}</dd></div>
          <div><dt className="text-muted">Marks for a correct answer</dt><dd className="font-medium text-navy">{test.marks_correct}</dd></div>
          <div><dt className="text-muted">Negative marks</dt><dd className="font-medium text-navy">{test.negative_marks || "None"}</dd></div>
          <div><dt className="text-muted">Attempts allowed</dt><dd className="font-medium text-navy">{test.max_attempts > 0 ? test.max_attempts : "Unlimited"}</dd></div>
          <div><dt className="text-muted">Opens</dt><dd className="font-medium text-navy">{test.available_from ? dateTime(test.available_from) : "Immediately"}</dd></div>
          <div><dt className="text-muted">Closes</dt><dd className="font-medium text-navy">{test.available_until ? dateTime(test.available_until) : "No closing time"}</dd></div>
          <div><dt className="text-muted">Review</dt><dd className="font-medium text-navy">{label(test.review_mode)}</dd></div>
        </dl>
      </section>

      {state === "upcoming" && <Alert tone="warn">This test has not opened yet.</Alert>}
      {state === "closed" && !open && <Alert>This test has closed. You can still view submitted results.</Alert>}
      {remaining === 0 && !open && <Alert tone="warn">You have used all attempts for this test.</Alert>}

      {canStart && (
        <ActionButton action="test.start" data={{ testId: test.id }} className="btn btn-primary">
          {open ? "Resume test" : "Start test"}
        </ActionButton>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your attempts</h2>
        {attempts.length ? (
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Started</th><th>Status</th><th>Score</th><th>Time</th><th></th></tr></thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td>{dateTime(a.started_at)}</td>
                    <td>{a.submitted_at ? (a.auto_submitted ? "Auto-submitted" : "Submitted") : "In progress"}</td>
                    <td>{a.submitted_at ? `${a.score}/${a.max_score} · ${percent(a.score, a.max_score)}%` : "—"}</td>
                    <td>{a.time_taken_seconds != null ? duration(a.time_taken_seconds) : "—"}</td>
                    <td><Link href={`/exam/${a.id}`} className="link text-sm">{a.submitted_at ? "View result" : "Resume"}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="card"><Empty title="No attempts yet">Start the test when you are ready. Your attempts will be listed here.</Empty></div>}
      </section>
    </div>
  );
}
