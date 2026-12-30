import { SubjectBars, TrendChart } from "@/components/student/trend-chart";
import { Empty, PageHeader, Stat } from "@/components/ui";
import { date } from "@/lib/format";
import { performance } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function PerformancePage() {
  const user = await requireUser("/dashboard/performance");
  const stats = await performance(user.id);
  const trend = [...stats.attempts].reverse().map((a) => ({ label: date(a.submitted_at), value: a.pct }));

  return (
    <div className="space-y-8">
      <PageHeader title="Performance" description="Averages, accuracy and subject-wise results from your submitted tests." />
      {stats.attempts.length ? (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <Stat label="Average" value={`${stats.average}%`} hint={`${stats.attempts.length} submitted ${stats.attempts.length === 1 ? "attempt" : "attempts"}`} />
            <Stat label="Best" value={`${stats.best}%`} />
            <Stat label="Accuracy" value={`${stats.accuracy}%`} hint="Correct answers among those attempted" />
          </section>
          <section className="panel">
            <h2 className="panel-title">Score trend</h2>
            <p className="mt-1 text-sm text-muted">Percentage on each submitted attempt, oldest to newest.</p>
            <div className="mt-4"><TrendChart points={trend} /></div>
          </section>
          <section className="panel">
            <h2 className="panel-title">Subject-wise performance</h2>
            <div className="mt-5">
              {stats.subjects.length ? <SubjectBars rows={stats.subjects} /> : <p className="text-sm text-muted">Subject breakdowns will appear after tests that record subjects.</p>}
            </div>
          </section>
        </>
      ) : (
        <div className="card"><Empty title="No performance data yet">Submit a test to see averages, trends and subject-wise bars.</Empty></div>
      )}
    </div>
  );
}
