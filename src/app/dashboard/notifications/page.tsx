import Link from "next/link";
import { ActionButton } from "@/components/form";
import { myNotifications } from "@/components/student/data";
import { Empty, PageHeader } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { requireUser } from "@/lib/session";

export default async function NotificationsPage() {
  const user = await requireUser("/dashboard/notifications");
  const rows = await myNotifications(user.id);
  const unread = rows.some((n) => !n.read_at);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Updates about enrolment, classes, tests and academy announcements."
        actions={unread ? <ActionButton action="notifications.read" className="btn btn-outline">Mark all as read</ActionButton> : undefined}
      />
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((n) => (
            <li key={n.id} className={`card p-5 ${n.read_at ? "" : "border-teal/30 bg-teal-soft/30"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{n.title}</h2>
                  {n.body && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{n.body}</p>}
                  <p className="mt-2 text-xs text-muted">{dateTime(n.created_at)}</p>
                </div>
                {n.link.startsWith("/") && !n.link.startsWith("//") && !/[\\\r\n\t]/.test(n.link) && <Link href={n.link} className="btn btn-quiet btn-sm">Open</Link>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card"><Empty title="No notifications">You will see academy updates here.</Empty></div>
      )}
    </div>
  );
}
