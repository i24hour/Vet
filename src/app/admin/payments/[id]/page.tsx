import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm, Hidden, TextArea } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FormSection, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { dateTime, money, validity } from "@/lib/format";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff("payments");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const o = await db.one(
    `select o.*, u.full_name, u.email, u.mobile, e.status as enrolment_status
     from orders o join users u on u.id = o.user_id left join enrolments e on e.order_id = o.id where o.id = $1`,
    [id],
  );
  if (!o) notFound();
  const events = await db.query("select * from payment_events where order_id = $1 order by created_at", [id]);

  return (
    <>
      <PageHeader title={o.receipt_no || "Payment"} description={`${o.full_name} · ${o.course_title}`} back={{ href: "/admin/payments", label: "Payments" }} />
      <div className="mb-5 flex flex-wrap gap-2">
        {o.gateway_order_id && <ActionButton action="admin.payment.reconcile" data={{ id }} className="btn btn-outline btn-sm">Re-check with gateway</ActionButton>}
        {o.receipt_no && <a href={`/api/receipts/${id}`} className="btn btn-quiet btn-sm">Download receipt</a>}
        <Link href={`/admin/students/${o.user_id}`} className="btn btn-quiet btn-sm">Student profile</Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <FormSection title="Details">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Amount</dt><dd>{money(o.amount_paise)}</dd></div>
            <div><dt className="text-muted">List price</dt><dd>{money(o.list_price_paise)}</dd></div>
            <div><dt className="text-muted">Discount</dt><dd>{money(o.discount_paise)}{o.coupon_code ? ` · ${o.coupon_code}` : ""}</dd></div>
            <div><dt className="text-muted">Validity</dt><dd>{validity(o.validity_days)}</dd></div>
            <div><dt className="text-muted">Payment</dt><dd><Status value={o.status} /></dd></div>
            <div><dt className="text-muted">Enrolment</dt><dd>{o.enrolment_status ? <Status value={o.enrolment_status} /> : "—"}</dd></div>
            <div><dt className="text-muted">Gateway order</dt><dd className="font-mono text-xs">{o.gateway_order_id || "—"}</dd></div>
            <div><dt className="text-muted">Transaction</dt><dd className="font-mono text-xs">{o.gateway_payment_id || "—"}</dd></div>
            <div><dt className="text-muted">Method</dt><dd>{o.method || "—"}</dd></div>
            <div><dt className="text-muted">Verified via</dt><dd>{o.verified_via || "—"}</dd></div>
            <div><dt className="text-muted">Paid</dt><dd>{dateTime(o.paid_at)}</dd></div>
            <div><dt className="text-muted">Created</dt><dd>{dateTime(o.created_at)}</dd></div>
            {o.failure_reason && <div className="sm:col-span-2"><dt className="text-muted">Failure</dt><dd>{o.failure_reason}</dd></div>}
            <div><dt className="text-muted">Refund</dt><dd>{o.refund_status === "none" ? "None" : <Status value={o.refund_status} />} {o.refund_reason}</dd></div>
          </dl>
        </FormSection>
        {can(user.role, "refunds") && o.status === "successful" && o.gateway_payment_id && (
          <FormSection title="Refund">
            {o.refund_status === "requested" && (
              <ActionForm action="admin.payment.refundReject" submit="Reject refund" submitClass="btn btn-danger-quiet" confirm="Reject this refund request?">
                <Hidden name="id" value={id} />
                <TextArea label="Reason" name="reason" required rows={3} />
              </ActionForm>
            )}
            {["none", "requested", "rejected"].includes(o.refund_status) && (
              <div className="mt-4">
                <ActionForm action="admin.payment.refundApprove" submit="Approve refund" submitClass="btn btn-danger" confirm="Refund this payment through the gateway? Course access will end when the refund is processed.">
                  <Hidden name="id" value={id} />
                  <TextArea label="Reason (optional)" name="reason" rows={2} />
                </ActionForm>
              </div>
            )}
          </FormSection>
        )}
      </div>
      <section className="mt-5">
        <h2 className="panel-title mb-3">Event log</h2>
        {events.length === 0 ? <div className="card"><Empty title="No events recorded">Gateway and checkout events will appear here.</Empty></div> : (
          <TableCard>
            <table className="table">
              <thead><tr><th>When</th><th>Event</th><th>Source</th></tr></thead>
              <tbody>{events.map((ev) => (
                <tr key={ev.id}><td>{dateTime(ev.created_at)}</td><td>{ev.event_type}</td><td>{ev.source}</td></tr>
              ))}</tbody>
            </table>
          </TableCard>
        )}
      </section>
    </>
  );
}
