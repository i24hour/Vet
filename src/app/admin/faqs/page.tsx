import { ActionButton, Modal } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FaqForm } from "@/components/admin/marketing-forms";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";

export default async function FaqsPage() {
  await requireStaff("marketing");
  const [rows, courses] = await Promise.all([
    db.query<{ id: string; course_id: string | null; question: string; answer: string; position: number; published: boolean; course_title: string | null }>("select f.*, c.title as course_title from faqs f left join courses c on c.id = f.course_id order by f.position, f.question"),
    db.query<{ id: string; title: string }>("select id, title from courses where merged_into is null order by title"),
  ]);
  return (
    <>
      <PageHeader title="FAQs" actions={<Modal trigger="New FAQ" title="New FAQ"><FaqForm courses={courses} /></Modal>} />
      {rows.length === 0 ? <div className="card"><Empty title="No FAQs">Add questions that appear on the public site or a course page.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Question</th><th>Course</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.id}>
                  <td className="font-medium text-navy">{f.question}</td>
                  <td>{f.course_title || "Academy-wide"}</td>
                  <td><Status value={f.published ? "published" : "draft"} /></td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Modal trigger="Edit" title="Edit FAQ" className="btn btn-quiet btn-sm"><FaqForm courses={courses} item={f} /></Modal>
                      <ActionButton action="admin.faq.delete" data={{ id: f.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this FAQ?">Delete</ActionButton>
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
