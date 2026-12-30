import { ActionButton, Modal } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { TestimonialForm } from "@/components/admin/marketing-forms";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";

export default async function TestimonialsPage() {
  await requireStaff("marketing");
  const rows = await db.query<{ id: string; name: string; context: string; quote: string; verified: boolean; verifier: string | null }>("select t.*, u.full_name as verifier from testimonials t left join users u on u.id = t.verified_by order by t.created_at desc");
  return (
    <>
      <PageHeader title="Testimonials" description="Only verified testimonials are shown on the public site." actions={<Modal trigger="New testimonial" title="New testimonial"><TestimonialForm /></Modal>} />
      {rows.length === 0 ? <div className="card"><Empty title="No testimonials">Add a quote, then verify it before it appears publicly.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Name</th><th>Quote</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className="font-medium text-navy">{t.name}<p className="text-xs text-muted">{t.context}</p></td>
                  <td className="max-w-md truncate">{t.quote}</td>
                  <td><Status value={t.verified ? "published" : "draft"} />{t.verified && t.verifier ? <p className="text-xs text-muted">by {t.verifier}</p> : null}</td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Modal trigger="Edit" title="Edit testimonial" className="btn btn-quiet btn-sm"><TestimonialForm item={t} /></Modal>
                      <ActionButton action="admin.testimonial.delete" data={{ id: t.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this testimonial?">Delete</ActionButton>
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
