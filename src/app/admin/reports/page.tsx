import { Empty, PageHeader } from "@/components/ui";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function ReportsPage() {
  await requireStaff("reports");
  const [byMonth, byCourse, enrolments, funnel, tests] = await Promise.all([
    db.query(`select to_char(paid_at at time zone 'Asia/Kolkata', 'YYYY-MM') as month, count(*)::int as payments, coalesce(sum(amount_paise),0)::bigint as revenue
              from orders where status = 'successful' and paid_at is not null group by 1 order by 1 desc limit 24`),
    db.query(`select c.title, count(*)::int as payments, coalesce(sum(o.amount_paise),0)::bigint as revenue
              from orders o join courses c on c.id = o.course_id where o.status = 'successful' group by c.id, c.title order by revenue desc`),
    db.query(`select c.title, count(*) filter (where e.status = 'active')::int as active, count(*)::int as total
              from courses c left join enrolments e on e.course_id = c.id group by c.id, c.title order by active desc, c.title`),
    db.query(`select status, count(*)::int as n from enquiries group by status order by status`),
    db.query(`select t.title, count(*)::int as attempts, round(avg(case when a.max_score > 0 then a.score * 100 / a.max_score end), 1) as avg_pct
              from tests t join attempts a on a.test_id = t.id and a.submitted_at is not null group by t.id, t.title order by attempts desc`),
  ]);

  return (
    <>
      <PageHeader title="Reports" description="Figures come from live orders, enrolments, enquiries and submitted tests." />
      <div className="mb-6 flex flex-wrap gap-2">
        {["students", "enrolments", "payments", "enquiries", "results"].map((k) => (
          <a key={k} href={`/api/admin/export/${k}`} className="btn btn-outline btn-sm">Export {k}</a>
        ))}
      </div>

      <section className="mb-6">
        <h2 className="panel-title mb-3">Revenue by month</h2>
        {byMonth.length === 0 ? <div className="card"><Empty title="No successful payments">Monthly revenue appears after the first successful payment.</Empty></div> : (
          <TableCard><table className="table"><thead><tr><th>Month</th><th>Payments</th><th>Revenue</th></tr></thead>
            <tbody>{byMonth.map((r) => <tr key={r.month}><td>{r.month}</td><td>{r.payments}</td><td>{money(Number(r.revenue))}</td></tr>)}</tbody></table></TableCard>
        )}
      </section>

      <section className="mb-6">
        <h2 className="panel-title mb-3">Revenue by course</h2>
        {byCourse.length === 0 ? <div className="card"><Empty title="No course revenue yet">Successful payments grouped by course will appear here.</Empty></div> : (
          <TableCard><table className="table"><thead><tr><th>Course</th><th>Payments</th><th>Revenue</th></tr></thead>
            <tbody>{byCourse.map((r) => <tr key={r.title}><td>{r.title}</td><td>{r.payments}</td><td>{money(Number(r.revenue))}</td></tr>)}</tbody></table></TableCard>
        )}
      </section>

      <section className="mb-6">
        <h2 className="panel-title mb-3">Enrolments by course</h2>
        {enrolments.length === 0 ? <div className="card"><Empty title="No courses">Create a course to see enrolment totals.</Empty></div> : (
          <TableCard><table className="table"><thead><tr><th>Course</th><th>Active</th><th>All enrolments</th></tr></thead>
            <tbody>{enrolments.map((r) => <tr key={r.title}><td>{r.title}</td><td>{r.active}</td><td>{r.total}</td></tr>)}</tbody></table></TableCard>
        )}
      </section>

      <section className="mb-6">
        <h2 className="panel-title mb-3">Enquiry funnel</h2>
        {funnel.length === 0 ? <div className="card"><Empty title="No enquiries">Status totals appear after the first enquiry.</Empty></div> : (
          <TableCard><table className="table"><thead><tr><th>Status</th><th>Count</th></tr></thead>
            <tbody>{funnel.map((r) => <tr key={r.status}><td>{r.status}</td><td>{r.n}</td></tr>)}</tbody></table></TableCard>
        )}
      </section>

      <section>
        <h2 className="panel-title mb-3">Test performance</h2>
        {tests.length === 0 ? <div className="card"><Empty title="No submitted tests">Average scores appear after students submit tests.</Empty></div> : (
          <TableCard><table className="table"><thead><tr><th>Test</th><th>Attempts</th><th>Average</th></tr></thead>
            <tbody>{tests.map((r) => <tr key={r.title}><td>{r.title}</td><td>{r.attempts}</td><td>{r.avg_pct ?? 0}%</td></tr>)}</tbody></table></TableCard>
        )}
      </section>
    </>
  );
}
