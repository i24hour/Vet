import { ActionButton, Modal } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { LiveForm } from "@/components/admin/live-form";
import { Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { managedCourseIds } from "@/lib/access";
import { dateTime, toLocalInput } from "@/lib/format";
import { courseChoices } from "@/lib/admin/guard";
import { requireStaff } from "@/lib/session";
import { andCourses, pageOf, pagesFor, qs, type Search } from "@/lib/admin/query";

export default async function LivePage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireStaff("content");
  const search = await searchParams;
  const { page, size, offset } = pageOf(search);
  const ids = await managedCourseIds(user);
  const params: unknown[] = [];
  const scope = andCourses(ids, "lc.course_id", params);
  const total = (await db.one<{ n: number }>(`select count(*)::int as n from live_classes lc where ${scope}`, params))?.n ?? 0;
  params.push(size, offset);
  const rows = await db.query<{
    id: string; course_id: string; title: string; description: string; starts_at: Date; duration_minutes: number; meeting_url: string; status: string; course_title: string;
  }>(
    `select lc.*, c.title as course_title from live_classes lc join courses c on c.id = lc.course_id
     where ${scope} order by lc.starts_at desc limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  const courses = await courseChoices(user);

  return (
    <>
      <PageHeader
        title="Live classes"
        description="Times are Indian Standard Time. Meeting links stay on this page and the student dashboard."
        actions={<Modal trigger="Schedule class" title="Schedule a live class"><LiveForm courses={courses} /></Modal>}
      />
      {rows.length === 0 ? (
        <div className="card"><Empty title="No live classes">Schedule a class for an assigned course.</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Class</th><th>Course</th><th>Starts</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((lc) => (
                <tr key={lc.id}>
                  <td className="font-medium text-navy">{lc.title}<p className="text-xs text-muted">{lc.duration_minutes} min{lc.meeting_url ? " · link added" : " · no link yet"}</p></td>
                  <td>{lc.course_title}</td>
                  <td>{dateTime(lc.starts_at)}</td>
                  <td><Status value={lc.status} /></td>
                  <td className="text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      {lc.status === "scheduled" && (
                        <Modal trigger="Edit" title="Edit live class" className="btn btn-quiet btn-sm">
                          <LiveForm courses={courses} item={{ ...lc, starts_at: toLocalInput(lc.starts_at) }} />
                        </Modal>
                      )}
                      {lc.status === "scheduled" && <ActionButton action="admin.live.cancel" data={{ id: lc.id }} className="btn btn-danger-quiet btn-sm" confirm="Cancel this class and notify enrolled students?">Cancel</ActionButton>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/live${qs(search, { page: p })}`} />
    </>
  );
}
