import { ActionButton, Modal } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { AnnouncementForm } from "@/components/admin/marketing-forms";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function AnnouncementsPage() {
  await requireStaff("marketing");
  const [rows, courses] = await Promise.all([
    db.query<{ id: string; course_id: string | null; title: string; body: string; important: boolean; published: boolean; created_at: Date; course_title: string | null }>("select a.*, c.title as course_title from announcements a left join courses c on c.id = a.course_id order by a.created_at desc"),
    db.query<{ id: string; title: string }>("select id, title from courses where merged_into is null order by title"),
  ]);
  return (
    <>
      <PageHeader title="Announcements" actions={<Modal trigger="New announcement" title="New announcement"><AnnouncementForm courses={courses} /></Modal>} />
      {rows.length === 0 ? <div className="card"><Empty title="No announcements">Publish a notice for all students or one course.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Title</th><th>Audience</th><th>Status</th><th>Created</th><th></th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="font-medium text-navy">{a.title}{a.important ? " · Important" : ""}</td>
                  <td>{a.course_title || "All students"}</td>
                  <td><Status value={a.published ? "published" : "draft"} /></td>
                  <td>{dateTime(a.created_at)}</td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Modal trigger="Edit" title="Edit announcement" className="btn btn-quiet btn-sm"><AnnouncementForm courses={courses} item={a} /></Modal>
                      <ActionButton action="admin.announcement.delete" data={{ id: a.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this announcement?">Delete</ActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </>
  );
}
