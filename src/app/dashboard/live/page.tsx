import { LiveJoin } from "@/components/student/live-join";
import { Empty, PageHeader, Status } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { myLiveClasses } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function LivePage() {
  const user = await requireUser("/dashboard/live");
  const [upcoming, past] = await Promise.all([myLiveClasses(user.id, false), myLiveClasses(user.id, true)]);

  const list = (rows: typeof upcoming, pastList: boolean) => rows.length ? (
    <ul className="space-y-3">
      {rows.map((c) => (
        <li key={c.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{c.title}</h3>
              <Status value={c.status} />
            </div>
            <p className="mt-1 text-sm text-muted">{c.course_title} · {dateTime(c.starts_at)} · {c.duration_minutes} minutes</p>
            {c.description && <p className="mt-2 text-sm text-slate">{c.description}</p>}
          </div>
          <LiveJoin id={c.id} startsAt={c.starts_at} durationMinutes={c.duration_minutes} status={c.status} hasLink={c.has_link} past={pastList} />
        </li>
      ))}
    </ul>
  ) : <div className="card"><Empty title={pastList ? "No past classes" : "No upcoming classes"}>{pastList ? "Completed classes will be listed here." : "When a live class is scheduled for your course, you can join it from this page."}</Empty></div>;

  return (
    <div className="space-y-10">
      <PageHeader title="Live classes" description="Join opens 15 minutes before the scheduled start. Meeting links are never shown on this page." />
      <section>
        <h2 className="mb-4 text-xl font-semibold">Upcoming</h2>
        {list(upcoming, false)}
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Past</h2>
        {list(past, true)}
      </section>
    </div>
  );
}
