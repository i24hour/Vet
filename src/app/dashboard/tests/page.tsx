import Link from "next/link";
import { availabilityCopy } from "@/components/student/copy";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { availability, availableTests, percent } from "@/lib/exams";
import { date, label } from "@/lib/format";
import { performance } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function TestsPage() {
  const user = await requireUser("/dashboard/tests");
  const [tests, stats] = await Promise.all([availableTests(user.id), performance(user.id)]);

  return (
    <div className="space-y-10">
      <PageHeader title="Tests" description="Topic tests, mocks and lesson quizzes available to you, with your submitted results." />
      <section>
        <h2 className="mb-4 text-xl font-semibold">Available tests</h2>
        {tests.length ? (
          <ul className="space-y-3">
            {tests.map((t) => {
              const state = availability(t);
              return (
                <li key={t.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{t.title}</h3>
                      <Badge tone={state === "open" ? "green" : state === "upcoming" ? "amber" : "gray"}>{availabilityCopy(state)}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">{t.course_title ?? "Academy test"} · {label(t.kind)} · {t.duration_minutes} min · {t.question_count} questions</p>
                    {t.best != null && <p className="mt-1 text-sm text-navy">Best score {t.best}%</p>}
                  </div>
                  <Link href={`/dashboard/tests/${t.id}`} className="btn btn-primary btn-sm">{t.open_attempt ? "Resume" : "View"}</Link>
                </li>
              );
            })}
          </ul>
        ) : <div className="card"><Empty title="No tests available">Published tests for your courses will appear here.</Empty></div>}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Results</h2>
        {stats.attempts.length ? (
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Test</th><th>Score</th><th>Submitted</th><th></th></tr></thead>
              <tbody>
                {stats.attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="font-medium text-navy">{a.title}</td>
                    <td>{a.score}/{a.max_score} · {percent(a.score, a.max_score)}%</td>
                    <td>{date(a.submitted_at)}</td>
                    <td><Link href={`/exam/${a.id}`} className="link text-sm">View result</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="card"><Empty title="No results yet">Your submitted attempts will be listed here.</Empty></div>}
      </section>
    </div>
  );
}
