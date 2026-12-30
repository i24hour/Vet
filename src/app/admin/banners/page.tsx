import { ActionButton, Modal } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { BannerForm } from "@/components/admin/marketing-forms";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function BannersPage() {
  await requireStaff("marketing");
  const rows = await db.query<{ id: string; message: string; link_url: string; link_label: string; starts_at: Date | null; ends_at: Date | null; active: boolean }>("select * from banners order by created_at desc");
  return (
    <>
      <PageHeader title="Banners" actions={<Modal trigger="New banner" title="New banner"><BannerForm /></Modal>} />
      {rows.length === 0 ? <div className="card"><Empty title="No banners">Add a site-wide notice with an optional link and schedule.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Message</th><th>Window</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="font-medium text-navy">{b.message}</td>
                  <td className="text-xs text-muted">{dateTime(b.starts_at)} – {dateTime(b.ends_at)}</td>
                  <td><Status value={b.active ? "active" : "draft"} /></td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Modal trigger="Edit" title="Edit banner" className="btn btn-quiet btn-sm"><BannerForm item={b} /></Modal>
                      <ActionButton action="admin.banner.delete" data={{ id: b.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this banner?">Delete</ActionButton>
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
