import Link from "next/link";
import { notFound } from "next/navigation";
import { FocusShell } from "@/components/student/topbar";
import { ExamPlayer } from "@/components/student/exam-player";
import { Alert, PageHeader } from "@/components/ui";
import { isUuid } from "@/lib/access";
import { getAttempt, percent, publicPaper, reviewAllowed } from "@/lib/exams";
import { duration } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Test", robots: { index: false, follow: false } };

export default async function ExamPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const user = await requireUser(`/exam/${attemptId}`);
  if (!isUuid(attemptId)) notFound();
  const row = await getAttempt(user.id, attemptId);
  if (!row) notFound();
  const { attempt, test } = row;

  if (!attempt.submitted_at) {
    const remaining = Math.max(0, Math.floor((+new Date(attempt.deadline_at) - Date.now()) / 1000));
    return (
      <ExamPlayer
        attemptId={attempt.id}
        title={test.title}
        questions={publicPaper(attempt.paper)}
        initial={attempt.answers}
        remainingSeconds={remaining}
      />
    );
  }

  const pct = percent(attempt.score, attempt.max_score);
  const review = reviewAllowed(test);

  return (
    <FocusShell>
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8">
      <PageHeader title={test.title} description="Your result" back={{ href: `/dashboard/tests/${test.id}`, label: "Back to test" }} />
      {attempt.auto_submitted && <Alert tone="warn">This attempt was submitted automatically when the time ended.</Alert>}
      <section className="panel mt-6">
        <p className="font-serif text-4xl font-semibold text-navy">{attempt.score} / {attempt.max_score}</p>
        <p className="mt-1 text-lg text-teal-dark">{pct}%</p>
        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div><dt className="text-muted">Correct</dt><dd className="text-lg font-semibold text-navy">{attempt.correct_count}</dd></div>
          <div><dt className="text-muted">Incorrect</dt><dd className="text-lg font-semibold text-navy">{attempt.incorrect_count}</dd></div>
          <div><dt className="text-muted">Unattempted</dt><dd className="text-lg font-semibold text-navy">{attempt.unattempted_count}</dd></div>
          <div><dt className="text-muted">Time taken</dt><dd className="text-lg font-semibold text-navy">{duration(attempt.time_taken_seconds ?? 0)}</dd></div>
        </dl>
      </section>

      {!!attempt.breakdown?.length && (
        <section className="panel mt-6">
          <h2 className="panel-title">Subject-wise performance</h2>
          <ul className="mt-4 space-y-3">
            {attempt.breakdown.map((b) => (
              <li key={b.subject} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium text-navy">{b.subject}</span>
                <span className="text-muted">{b.score}/{b.max} · {b.correct} correct · {b.incorrect} incorrect · {b.unattempted} unattempted</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {review ? (
        <section className="mt-6 space-y-4">
          <h2 className="text-xl font-semibold">Answer review</h2>
          {attempt.paper.map((q, i) => {
            const chosen = attempt.answers[q.id];
            const state = chosen === undefined ? "unattempted" : chosen === q.correct ? "correct" : "incorrect";
            return (
              <article key={q.id} className="card p-5">
                <p className="text-xs text-muted">Question {i + 1} · {q.subject}</p>
                <h3 className="mt-2 text-lg font-semibold">{q.prompt}</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {q.options.map((opt, idx) => {
                    const right = idx === q.correct;
                    const picked = chosen === idx;
                    return (
                      <li key={idx} className={`rounded-md border px-3 py-2 ${right ? "border-emerald-200 bg-emerald-50" : picked ? "border-red-200 bg-red-50" : "border-line"}`}>
                        {String.fromCharCode(65 + idx)}. {opt}
                        {right && <span className="ml-2 text-xs font-semibold text-emerald-800">Correct answer</span>}
                        {picked && !right && <span className="ml-2 text-xs font-semibold text-red-700">Your answer</span>}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-sm text-muted">{state === "unattempted" ? "You did not attempt this question." : state === "correct" ? "You answered correctly." : "Your answer was incorrect."}</p>
                {q.explanation && <p className="mt-2 text-sm text-slate">{q.explanation}</p>}
              </article>
            );
          })}
        </section>
      ) : (
        <Alert>Answer review is not available for this test yet.</Alert>
      )}

      <div className="mt-8"><Link href="/dashboard/tests" className="btn btn-outline">All tests</Link></div>
    </div>
    </FocusShell>
  );
}
