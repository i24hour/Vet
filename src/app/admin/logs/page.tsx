import { ActionButton } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { pageOf, pagesFor, qs, sp, type Search } from "@/lib/admin/query";

export default async function LogsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff("audit");
  const search = await searchParams;
  const tab = sp(search, "tab") || "audit";
  const { page, size, offset } = pageOf(search, 40);

  const auditTotal = (await db.one<{ n: number }>("select count(*)::int as n from audit_logs"))?.n ?? 0;
  const errorTotal = (await db.one<{ n: number }>("select count(*)::int as n from error_logs"))?.n ?? 0;
  const outboxTotal = (await db.one<{ n: number }>("select count(*)::int as n from outbox"))?.n ?? 0;

  const audit = tab === "audit" ? await db.query("select * from audit_logs order by created_at desc limit $1 offset $2", [size, offset]) : [];
  const errors = tab === "errors" ? await db.query("select * from error_logs order by created_at desc limit $1 offset $2", [size, offset]) : [];
  const outbox = tab === "outbox" ? await db.query("select id, channel, event, recipient, subject, status, attempts, last_error, sensitive, created_at, sent_at from outbox order by created_at desc limit $1 offset $2", [size, offset]) : [];
  const total = tab === "errors" ? errorTotal : tab === "outbox" ? outboxTotal : auditTotal;

  return (
    <>
      <PageHeader
        title="Logs"
        description="Audit history, application errors and the email outbox."
        actions={<ActionButton action="admin.jobs.run" className="btn btn-primary" confirm="Run scheduled jobs now?">Run scheduled jobs now</ActionButton>}
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <a href="/admin/logs?tab=audit" className={`btn btn-sm ${tab === "audit" ? "btn-primary" : "btn-quiet"}`}>Audit</a>
        <a href="/admin/logs?tab=errors" className={`btn btn-sm ${tab === "errors" ? "btn-primary" : "btn-quiet"}`}>Errors</a>
        <a href="/admin/logs?tab=outbox" className={`btn btn-sm ${tab === "outbox" ? "btn-primary" : "btn-quiet"}`}>Outbox</a>
      </div>

      {tab === "audit" && (audit.length === 0 ? <div className="card"><Empty title="No audit entries">Staff actions will be recorded here.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead>
            <tbody>{audit.map((r) => (
              <tr key={r.id}><td>{dateTime(r.created_at)}</td><td>{r.actor_email}</td><td>{r.action}</td><td>{r.entity} {r.entity_id}</td></tr>
            ))}</tbody>
          </table>
        </TableCard>
      ))}

      {tab === "errors" && (errors.length === 0 ? <div className="card"><Empty title="No errors logged">Application errors will appear here.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>When</th><th>Source</th><th>Message</th></tr></thead>
            <tbody>{errors.map((r) => (
              <tr key={r.id}><td>{dateTime(r.created_at)}</td><td>{r.source}</td><td>{r.message}</td></tr>
            ))}</tbody>
          </table>
        </TableCard>
      ))}

      {tab === "outbox" && (outbox.length === 0 ? <div className="card"><Empty title="Outbox is empty">Queued email and WhatsApp messages will appear here.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>When</th><th>Recipient</th><th>Subject</th><th>Status</th><th></th></tr></thead>
            <tbody>{outbox.map((r) => (
              <tr key={r.id}>
                <td>{dateTime(r.created_at)}</td>
                <td>{r.sensitive ? "Hidden" : r.recipient}<p className="text-xs text-muted">{r.channel} · {r.event}</p></td>
                <td>{r.sensitive ? "Sensitive message" : r.subject}{r.last_error && <p className="text-xs text-red-700">{r.last_error}</p>}</td>
                <td><Status value={r.status} /></td>
                <td>{r.status === "failed" && !r.sensitive && <ActionButton action="admin.outbox.retry" data={{ id: r.id }} className="btn btn-quiet btn-sm">Retry</ActionButton>}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableCard>
      ))}

      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/logs${qs({ tab }, { page: p })}`} />
    </>
  );
}
