import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { notFoundError } from "@/lib/errors";
import { audit } from "@/lib/monitor";
import { approveRefund, reconcileOrder, rejectRefund } from "@/lib/payments";
import { id, optional, text } from "@/lib/validate";

export const paymentAdminActions: Record<string, Action> = {
  "admin.payment.reconcile": action("payments", z.object({ id }), async (i, { user, ip }) => {
    const order = await db.one("select id from orders where id = $1", [i.id]);
    if (!order) throw notFoundError("Payment not found.");
    const status = await reconcileOrder(i.id, "admin");
    await audit(user, "payment.reconcile", "order", i.id, { status }, ip);
    return { message: `Gateway status: ${status}.` };
  }),
  "admin.payment.refundApprove": action("refunds", z.object({ id, reason: optional(1000) }), async (i, { user, ip }) => {
    await approveRefund(user, i.id, i.reason, ip);
    return { message: "Refund submitted to the payment gateway." };
  }),
  "admin.payment.refundReject": action("refunds", z.object({ id, reason: text(1000, 5, "Reason") }), async (i, { user, ip }) => {
    await rejectRefund(user, i.id, i.reason, ip);
    return { message: "Refund request rejected." };
  }),
};
