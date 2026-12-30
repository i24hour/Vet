import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm, TextArea } from "@/components/form";
import { orderDetail, orderHeadline, refundLabel } from "@/components/student/copy";
import { ownOrder } from "@/components/student/data";
import { Alert, PageHeader, Status } from "@/components/ui";
import { dateTime, money, validity } from "@/lib/format";
import { refundEligible } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { requireUser } from "@/lib/session";

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/payments/${id}`);
  const order = await ownOrder(user.id, id);
  if (!order) notFound();
  const settings = await getSettings();
  const windowDays = Number(settings.refund_window_days) || 0;
  const canRefund = refundEligible(order, windowDays);
  const retry = order.status === "failed" || order.status === "cancelled" || order.status === "pending";

  return (
    <div className="space-y-6">
      <PageHeader title={orderHeadline(order.status)} description={order.course_title} back={{ href: "/dashboard/payments", label: "All payments" }} />
      <Alert tone={order.status === "successful" ? "success" : order.status === "failed" ? "error" : order.status === "pending" ? "warn" : "info"}>
        {orderDetail(order.status)}
        {order.failure_reason ? ` ${order.failure_reason}` : ""}
      </Alert>

      <section className="panel">
        <div className="flex flex-wrap items-center gap-2">
          <Status value={order.status} />
          {order.refund_status !== "none" && <Status value={order.refund_status} />}
        </div>
        <dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Amount</dt><dd className="font-medium text-navy">{money(order.amount_paise)}</dd></div>
          <div><dt className="text-muted">List price</dt><dd>{money(order.list_price_paise)}</dd></div>
          {order.discount_paise > 0 && <div><dt className="text-muted">Discount</dt><dd>{money(order.discount_paise)}{order.coupon_code ? ` · ${order.coupon_code}` : ""}</dd></div>}
          <div><dt className="text-muted">Validity</dt><dd>{validity(order.validity_days)}</dd></div>
          <div><dt className="text-muted">Created</dt><dd>{dateTime(order.created_at)}</dd></div>
          {order.paid_at && <div><dt className="text-muted">Paid</dt><dd>{dateTime(order.paid_at)}</dd></div>}
          {order.receipt_no && <div><dt className="text-muted">Receipt</dt><dd>{order.receipt_no}</dd></div>}
          {order.gateway_payment_id && <div><dt className="text-muted">Transaction ID</dt><dd className="break-all">{order.gateway_payment_id}</dd></div>}
          {order.method && <div><dt className="text-muted">Method</dt><dd>{order.method}</dd></div>}
          <div><dt className="text-muted">Refund</dt><dd>{refundLabel(order.refund_status)}</dd></div>
        </dl>
      </section>

      <div className="flex flex-wrap gap-2">
        {order.status === "successful" && <Link href={`/learn/${order.slug}`} className="btn btn-primary">Start learning</Link>}
        {(order.status === "pending" || order.status === "failed" || order.status === "cancelled") && (
          <ActionButton action="checkout.check" data={{ orderId: order.id }} className="btn btn-outline">Re-check status</ActionButton>
        )}
        {retry && order.status !== "successful" && <Link href={`/checkout/${order.slug}`} className="btn btn-outline">Try again</Link>}
        {order.receipt_no && <a href={`/api/receipts/${order.id}`} className="btn btn-quiet">Download receipt</a>}
      </div>

      {canRefund && (
        <section className="panel">
          <h2 className="panel-title">Request a refund</h2>
          <p className="mt-1 mb-4 text-sm text-muted">Refund requests are reviewed by the academy. Access ends only after a refund is processed.</p>
          <ActionForm action="checkout.refund" data={{ orderId: order.id }} submit="Submit refund request" confirm="Submit this refund request?">
            <TextArea label="Reason" name="reason" required minLength={10} hint="Please share at least 10 characters." />
          </ActionForm>
        </section>
      )}
      {order.refund_status === "requested" && <Alert tone="warn">Your refund request is with the academy. We will email you when it is reviewed.</Alert>}
      {order.refund_reason && order.refund_status !== "none" && <p className="text-sm text-muted">Reason: {order.refund_reason}</p>}
    </div>
  );
}
