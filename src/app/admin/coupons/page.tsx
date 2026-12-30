import { ActionButton, Modal } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { CouponForm } from "@/components/admin/marketing-forms";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function CouponsPage() {
  await requireStaff("marketing");
  const [rows, courses] = await Promise.all([
    db.query<{ id: string; code: string; description: string; kind: string; value: number; course_id: string | null; max_uses: number | null; starts_at: Date | null; expires_at: Date | null; active: boolean; used_count: number; course_title: string | null }>("select c.*, co.title as course_title from coupons c left join courses co on co.id = c.course_id order by c.created_at desc"),
    db.query<{ id: string; title: string }>("select id, title from courses where merged_into is null order by title"),
  ]);
  return (
    <>
      <PageHeader title="Coupons" description="Percent discounts, or flat amounts entered in rupees and stored as paise." actions={<Modal trigger="New coupon" title="New coupon"><CouponForm courses={courses} /></Modal>} />
      {rows.length === 0 ? <div className="card"><Empty title="No coupons">Create a code for a percentage or flat discount.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Code</th><th>Discount</th><th>Course</th><th>Uses</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium text-navy">{c.code}</td>
                  <td>{c.kind === "percent" ? `${c.value}%` : money(c.value)}</td>
                  <td>{c.course_title || "Any course"}</td>
                  <td>{c.used_count}{c.max_uses != null ? ` / ${c.max_uses}` : ""}</td>
                  <td><Status value={c.active ? "active" : "draft"} /></td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Modal trigger="Edit" title="Edit coupon" className="btn btn-quiet btn-sm"><CouponForm courses={courses} item={c} /></Modal>
                      <ActionButton action="admin.coupon.delete" data={{ id: c.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this coupon?">Delete</ActionButton>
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
