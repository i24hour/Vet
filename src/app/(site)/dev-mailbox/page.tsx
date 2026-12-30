import { notFound } from "next/navigation";
import { devMailbox } from "@/lib/config";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Development mailbox", robots: { index: false } };

export default async function DevMailbox() {
  if (!devMailbox()) notFound();
  const rows = await db.query("select * from outbox order by created_at desc limit 50");
  return (
    <div className="container-x max-w-3xl space-y-4 py-10">
      <h1 className="text-3xl font-semibold">Development mailbox</h1>
      <p className="text-sm text-muted">Visible only in local development. These emails were not sent.</p>
      {rows.map((r) => {
        const link = r.payload?.url ? new URL(r.payload.url) : null;
        return (
          <div key={r.id} className="panel text-sm">
            <p className="text-xs text-muted">To {r.recipient} · {dateTime(r.created_at)}</p>
            <p className="mt-1 font-semibold text-navy">{r.subject}</p>
            <p className="mt-2 whitespace-pre-line">{r.body}</p>
            {link && <a className="link mt-3 inline-block" href={link.pathname + link.search}>{r.payload.cta}</a>}
          </div>
        );
      })}
    </div>
  );
}
