import { db, type Db } from "./db";
import { mustVerifyEmail, type User } from "./auth";
import { hasEnrolment } from "./access";
import { env } from "./config";
import { sha256 } from "./crypto";
import { AppError, notFoundError } from "./errors";
import { date, money, validity } from "./format";
import { audit, logError } from "./monitor";
import { notifyAdmins, notifyUser } from "./notify";
import { gateway, gatewayReady, verifyCheckoutSignature, verifyWebhookSignature, type GatewayPayment } from "./razorpay";
import { getSettings } from "./settings";

export interface Order {
  id: string; user_id: string; course_id: string; course_title: string; validity_days: number | null;
  list_price_paise: number; discount_paise: number; amount_paise: number; currency: string;
  coupon_id: string | null; coupon_code: string; status: "pending" | "successful" | "failed" | "cancelled" | "refunded";
  gateway: string; gateway_order_id: string | null; gateway_payment_id: string | null; method: string;
  failure_reason: string; verified_via: string; receipt_no: string | null; refund_id: string;
  refund_status: "none" | "requested" | "processing" | "processed" | "rejected"; refund_reason: string;
  refund_requested_at: Date | null; refunded_at: Date | null; paid_at: Date | null; created_at: Date;
}

export interface Coupon { id: string; code: string; kind: "percent" | "flat"; value: number; course_id: string | null; max_uses: number | null; used_count: number; starts_at: Date | null; expires_at: Date | null; active: boolean }

export const enrolmentOpen = (c: { status: string; price_confirmed: boolean; syllabus_verified: boolean }) =>
  c.status === "published" && c.price_confirmed && c.syllabus_verified;

export function discountFor(c: Pick<Coupon, "kind" | "value">, price: number) {
  const raw = c.kind === "percent" ? Math.round((price * Math.min(c.value, 100)) / 100) : c.value;
  const discount = Math.min(Math.max(raw, 0), price);
  const rest = price - discount;
  // Razorpay cannot charge less than ₹1.
  return rest > 0 && rest < 100 ? Math.max(price - 100, 0) : discount;
}

export async function findCoupon(code: string, courseId: string, q: Db = db): Promise<Coupon> {
  const c = await q.one<Coupon>("select * from coupons where code = $1", [code.trim().toUpperCase()]);
  const now = Date.now();
  const invalid = !c || !c.active || (c.course_id && c.course_id !== courseId) || (c.starts_at && +c.starts_at > now) ||
    (c.expires_at && +c.expires_at < now) || (c.max_uses !== null && c.used_count >= c.max_uses);
  if (invalid) throw new AppError("This coupon is invalid or has expired.", 400, { coupon: "Invalid or expired coupon" });
  return c!;
}

async function event(q: Db, orderId: string | null, key: string, type: string, source: string, detail: object = {}) {
  const row = await q.one(
    "insert into payment_events (order_id, event_key, event_type, source, detail) values ($1,$2,$3,$4,$5::jsonb) on conflict (event_key) do nothing returning id",
    [orderId, key, type, source, JSON.stringify(detail)],
  );
  return !!row;
}

export async function grantEnrolment(
  q: Db,
  i: { userId: string; courseId: string; days: number | null; source: "payment" | "manual" | "free" | "legacy"; orderId?: string | null; grantedBy?: string | null; note?: string },
) {
  return (await q.one<{ id: string; expires_at: Date | null }>(
    `insert into enrolments (user_id, course_id, order_id, source, expires_at, granted_by, note)
     values ($1,$2,$3,$4, case when $5::int is null then null else now() + make_interval(days => $5::int) end, $6, $7)
     on conflict (user_id, course_id) do update set
       order_id = coalesce(excluded.order_id, enrolments.order_id), source = excluded.source, status = 'active',
       starts_at = now(), expires_at = excluded.expires_at, granted_by = excluded.granted_by, note = excluded.note, updated_at = now()
     returning id, expires_at`,
    [i.userId, i.courseId, i.orderId ?? null, i.source, i.days, i.grantedBy ?? null, i.note ?? ""],
  ))!;
}

async function notifyEnrolment(q: Db, userId: string, title: string, slug: string, expires: Date | null, key: string) {
  await notifyUser(userId, {
    event: "enrolment", subject: `You are enrolled in ${title}`,
    body: `Your enrolment in ${title} is confirmed.\n${expires ? `Access is valid until ${date(expires)}.` : "You have lifetime access."}`,
    link: `/learn/${slug}`, cta: "Start learning", dedupe: `enrol:${key}`,
  }, q);
}

export type CheckoutResult =
  | { kind: "enrolled"; orderId: string }
  | { kind: "gateway"; orderId: string; gatewayOrderId: string; amount: number; keyId: string; courseTitle: string };

export async function startCheckout(user: User, courseId: string, couponCode = ""): Promise<CheckoutResult> {
  const course = await db.one("select * from courses where id = $1 and status = 'published'", [courseId]);
  if (!course) throw notFoundError("This course is not available.");
  if (!enrolmentOpen(course as any)) throw new AppError("Enrolment for this course has not opened yet. Send an enquiry and we will contact you.");
  if (await mustVerifyEmail(user)) throw new AppError("Please verify your email address before enrolling.", 403);
  if (await hasEnrolment(user.id, courseId)) throw new AppError("You are already enrolled in this course.", 409);

  const coupon = couponCode && course.price_paise > 0 ? await findCoupon(couponCode, courseId) : null;
  const discount = coupon ? discountFor(coupon, course.price_paise) : 0;
  const amount = course.price_paise - discount;
  const insert = (q: Db, gw: string) =>
    q.one<Order>(
      `insert into orders (user_id, course_id, course_title, validity_days, list_price_paise, discount_paise, amount_paise, coupon_id, coupon_code, gateway)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,
      [user.id, courseId, course.title, course.validity_days, course.price_paise, discount, amount, coupon?.id ?? null, coupon?.code ?? "", gw],
    );

  if (amount === 0) {
    const orderId = await db.tx(async (t) => {
      await t.query("select id from users where id = $1 for update", [user.id]);
      if (await hasEnrolment(user.id, courseId, t)) throw new AppError("You are already enrolled in this course.", 409);
      if (coupon) {
        const used = await t.one("update coupons set used_count = used_count + 1 where id = $1 and (max_uses is null or used_count < max_uses) returning id", [coupon.id]);
        if (!used) throw new AppError("This coupon has reached its usage limit.");
      }
      const o = (await insert(t, "none"))!;
      await t.query("update orders set status = 'successful', paid_at = now(), verified_via = 'free', receipt_no = 'TOP-' || to_char(now(),'YYYY') || '-' || nextval('receipt_seq') where id = $1", [o.id]);
      const e = await grantEnrolment(t, { userId: user.id, courseId, days: course.validity_days, source: "free", orderId: o.id });
      await notifyEnrolment(t, user.id, course.title, course.slug, e.expires_at, o.id);
      return o.id;
    });
    return { kind: "enrolled", orderId };
  }

  if (!gatewayReady()) throw new AppError("Online payments are not available right now. Please send an enquiry or contact support.", 503);

  // Reuse a recent open order so repeated clicks do not create duplicates.
  const existing = await db.one<Order>(
    `select * from orders where user_id = $1 and course_id = $2 and status = 'pending' and gateway_order_id is not null
       and amount_paise = $3 and coupon_code = $4 and validity_days is not distinct from $5::int and created_at > now() - interval '30 minutes'
     order by created_at desc limit 1`,
    [user.id, courseId, amount, coupon?.code ?? "", course.validity_days],
  );
  const result = (o: Order): CheckoutResult => ({ kind: "gateway", orderId: o.id, gatewayOrderId: o.gateway_order_id!, amount: o.amount_paise, keyId: env("RAZORPAY_KEY_ID"), courseTitle: o.course_title });
  if (existing) return result(existing);

  const order = (await insert(db, "razorpay"))!;
  try {
    const g = await gateway().createOrder({ amount, receipt: order.id, notes: { order_id: order.id, course: course.slug } });
    if (g.amount !== amount) throw new AppError("The payment gateway returned an unexpected amount.", 502);
    const updated = (await db.one<Order>("update orders set gateway_order_id = $2, updated_at = now() where id = $1 returning *", [order.id, g.id]))!;
    await event(db, order.id, `created:${order.id}`, "order.created", "checkout", { gateway_order_id: g.id, amount });
    return result(updated);
  } catch (err) {
    await db.query("update orders set status = 'failed', failure_reason = 'Could not create gateway order', updated_at = now() where id = $1", [order.id]);
    throw err;
  }
}

/** Applies a payment fetched from or signed by the gateway. Idempotent. */
export async function applyPayment(p: GatewayPayment, source: string): Promise<Order["status"]> {
  const order = await db.one<Order>("select * from orders where gateway_order_id = $1", [p.order_id]);
  if (!order) throw notFoundError("Order not found.");
  if (order.status === "successful" || order.status === "refunded") {
    if (p.status === "captured" && order.gateway_payment_id !== p.id) {
      if (await event(db, order.id, `duplicate:${p.id}`, "payment.duplicate", source, { payment_id: p.id })) {
        await logError("payments", `Second captured payment ${p.id} for order ${order.id}`);
        await notifyAdmins({ event: "admin_refund_request", subject: "Duplicate payment received", body: `Payment ${p.id} was captured for an order that is already paid (${order.course_title}). Please review and refund it in Razorpay.`, link: `/admin/payments/${order.id}` });
      }
    }
    return order.status;
  }
  if (p.amount !== order.amount_paise || p.currency !== order.currency) {
    await event(db, order.id, `mismatch:${p.id}`, "payment.mismatch", source, { payment_id: p.id, amount: p.amount, currency: p.currency });
    await logError("payments", `Amount mismatch on order ${order.id}`);
    throw new AppError("The payment amount did not match this order. Please contact support.", 400);
  }

  let payment = p;
  if (payment.status === "authorized") {
    try {
      payment = await gateway().capture(payment.id, order.amount_paise);
    } catch {
      payment = await gateway().fetchPayment(payment.id);
    }
  }

  if (payment.status === "captured") {
    return db.tx(async (t) => {
      const locked = (await t.one<Order>("select * from orders where id = $1 for update", [order.id]))!;
      if (locked.status === "successful" || locked.status === "refunded") return locked.status;
      const paid = (await t.one<Order>(
        `update orders set status = 'successful', gateway_payment_id = $2, method = $3, verified_via = $4, failure_reason = '',
           paid_at = now(), updated_at = now(), receipt_no = 'TOP-' || to_char(now(),'YYYY') || '-' || nextval('receipt_seq')
         where id = $1 returning *`,
        [order.id, payment.id, payment.method ?? "", source],
      ))!;
      await event(t, order.id, `captured:${payment.id}`, "payment.captured", source, { payment_id: payment.id, method: payment.method });
      if (paid.coupon_id) await t.query("update coupons set used_count = used_count + 1 where id = $1", [paid.coupon_id]);
      // Follow a course that was merged while the payment was in flight.
      const course = (await t.one("select coalesce(m.id, c.id) as id, coalesce(m.slug, c.slug) as slug from courses c left join courses m on m.id = c.merged_into where c.id = $1", [paid.course_id]))!;
      const e = await grantEnrolment(t, { userId: paid.user_id, courseId: course.id, days: paid.validity_days, source: "payment", orderId: paid.id });
      await notifyUser(paid.user_id, {
        event: "payment_success", subject: `Payment received: ${money(paid.amount_paise)}`,
        body: `We have received your payment of ${money(paid.amount_paise)} for ${paid.course_title}.\nReceipt: ${paid.receipt_no}\nTransaction ID: ${payment.id}\nValidity: ${validity(paid.validity_days)}`,
        link: `/dashboard/payments/${paid.id}`, cta: "View receipt", dedupe: `paid:${paid.id}`,
      }, t);
      await notifyEnrolment(t, paid.user_id, paid.course_title, course.slug, e.expires_at, paid.id);
      const buyer = await t.one("select full_name, email from users where id = $1", [paid.user_id]);
      await notifyAdmins({
        event: "admin_payment_success", subject: `Payment received: ${money(paid.amount_paise)} for ${paid.course_title}`,
        body: `${buyer?.full_name} (${buyer?.email}) paid ${money(paid.amount_paise)}.\nTransaction ID: ${payment.id}`,
        link: `/admin/payments/${paid.id}`, cta: "View payment", dedupe: `paid-admin:${paid.id}`,
      }, t);
      return "successful" as const;
    });
  }

  if (payment.status === "failed") {
    return db.tx(async (t) => {
      const reason = (payment.error_description || "Payment failed").slice(0, 300);
      const row = await t.one<Order>(
        "update orders set status = 'failed', failure_reason = $2, method = $3, updated_at = now() where id = $1 and status in ('pending','cancelled','failed') returning *",
        [order.id, reason, payment.method ?? ""],
      );
      if (!row) return (await t.one<Order>("select status from orders where id = $1", [order.id]))!.status;
      if (await event(t, order.id, `failed:${payment.id}`, "payment.failed", source, { payment_id: payment.id, reason })) {
        await notifyUser(order.user_id, {
          event: "payment_failed", subject: "Your payment was not completed",
          body: `Your payment of ${money(order.amount_paise)} for ${order.course_title} failed.\nReason: ${reason}\n\nIf money was debited, your bank normally reverses it automatically. You can try again from your dashboard.`,
          link: `/dashboard/payments/${order.id}`, cta: "View payment", dedupe: `failed:${payment.id}`,
        }, t);
        await notifyAdmins({ event: "admin_payment_failed", subject: `Payment failed: ${order.course_title}`, body: `Amount: ${money(order.amount_paise)}\nReason: ${reason}`, link: `/admin/payments/${order.id}`, dedupe: `failed-admin:${payment.id}` }, t);
      }
      return "failed" as const;
    });
  }
  return order.status;
}

async function ownOrder(userId: string, orderId: string) {
  const o = await db.one<Order>("select * from orders where id = $1 and user_id = $2", [orderId, userId]);
  if (!o) throw notFoundError("Order not found.");
  return o;
}

export async function confirmCheckout(userId: string, orderId: string, paymentId: string, signature: string) {
  const order = await ownOrder(userId, orderId);
  if (!order.gateway_order_id || !verifyCheckoutSignature(order.gateway_order_id, paymentId, signature)) {
    await event(db, order.id, `badsig:${order.id}:${sha256(paymentId + signature).slice(0, 16)}`, "payment.bad_signature", "checkout");
    throw new AppError("We could not verify this payment. If money was debited, your enrolment will update automatically once the bank confirms it.", 400);
  }
  const payment = await gateway().fetchPayment(paymentId);
  if (payment.order_id !== order.gateway_order_id) throw new AppError("This payment belongs to a different order.");
  return applyPayment(payment, "checkout");
}

/** Asks the gateway for the true state of an order. */
export async function reconcileOrder(orderId: string, source = "reconcile"): Promise<Order["status"]> {
  const order = await db.one<Order>("select * from orders where id = $1", [orderId]);
  if (!order) throw notFoundError("Order not found.");
  if (!order.gateway_order_id || order.status === "successful" || order.status === "refunded" || !gatewayReady()) return order.status;
  const payments = await gateway().orderPayments(order.gateway_order_id);
  const pick = payments.find((p) => p.status === "captured") ?? payments.find((p) => p.status === "authorized") ??
    (payments.length && payments.every((p) => p.status === "failed") ? payments[0] : undefined);
  return pick ? applyPayment(pick, source) : order.status;
}

export async function checkOwnOrder(userId: string, orderId: string) {
  await ownOrder(userId, orderId);
  return reconcileOrder(orderId, "student-check");
}

export async function cancelCheckout(userId: string, orderId: string) {
  await ownOrder(userId, orderId);
  const status = await reconcileOrder(orderId, "dismiss").catch(() => "pending" as const);
  if (status !== "pending") return status;
  const row = await db.one("update orders set status = 'cancelled', updated_at = now() where id = $1 and status = 'pending' returning id", [orderId]);
  if (row) await event(db, orderId, `cancelled:${orderId}`, "order.cancelled", "checkout");
  return row ? "cancelled" : (await ownOrder(userId, orderId)).status;
}

export async function handleWebhook(raw: string, signature: string, eventId: string) {
  if (!verifyWebhookSignature(raw, signature)) throw new AppError("Invalid signature", 400);
  const body = JSON.parse(raw);
  const key = `wh:${eventId || sha256(raw)}`;
  if (await db.one("select 1 from payment_events where event_key = $1", [key])) return "duplicate";
  const type: string = body.event ?? "";
  const payment: GatewayPayment | undefined = body.payload?.payment?.entity;
  const refund = body.payload?.refund?.entity;
  let orderId: string | null = null;
  if (payment?.order_id) {
    orderId = (await db.one<{ id: string }>("select id from orders where gateway_order_id = $1", [payment.order_id]))?.id ?? null;
    if (orderId && ["payment.captured", "payment.authorized", "order.paid", "payment.failed"].includes(type)) await applyPayment(payment, "webhook");
  }
  if (refund?.payment_id) {
    const o = await db.one<Order>("select * from orders where gateway_payment_id = $1", [refund.payment_id]);
    orderId = o?.id ?? null;
    if (o && type === "refund.processed" && (refund.amount >= o.amount_paise || (payment?.amount_refunded ?? 0) >= o.amount_paise)) await markRefunded(o.id, refund.id, "webhook");
    if (o && type === "refund.failed") {
      await db.query("update orders set refund_status = 'requested', updated_at = now() where id = $1 and status = 'successful'", [o.id]);
      await logError("payments", `Refund failed for order ${o.id}`);
    }
  }
  // Recorded after processing so a crash mid-way lets Razorpay retry.
  await event(db, orderId, key, type, "webhook", { payment_id: payment?.id ?? refund?.payment_id, refund_id: refund?.id });
  return "ok";
}

export function refundEligible(o: Pick<Order, "status" | "refund_status" | "paid_at" | "amount_paise" | "gateway">, windowDays: number) {
  return o.status === "successful" && o.gateway === "razorpay" && o.amount_paise > 0 && o.refund_status === "none" && !!o.paid_at &&
    windowDays > 0 && Date.now() - +new Date(o.paid_at) <= windowDays * 86400000;
}

export async function requestRefund(user: User, orderId: string, reason: string) {
  const o = await ownOrder(user.id, orderId);
  const days = Number((await getSettings()).refund_window_days) || 0;
  if (!refundEligible(o, days)) throw new AppError("This payment is not eligible for an online refund request. Please contact support.");
  await db.tx(async (t) => {
    const row = await t.one("update orders set refund_status = 'requested', refund_reason = $2, refund_requested_at = now(), updated_at = now() where id = $1 and refund_status = 'none' returning id", [o.id, reason]);
    if (!row) throw new AppError("A refund has already been requested.");
    await event(t, o.id, `refund-req:${o.id}`, "refund.requested", "student", { reason });
    await notifyAdmins({ event: "admin_refund_request", subject: `Refund requested: ${o.course_title}`, body: `${user.full_name} (${user.email}) requested a refund of ${money(o.amount_paise)}.\n\n${reason}`, link: `/admin/payments/${o.id}`, cta: "Review request" }, t);
  });
}

export async function markRefunded(orderId: string, refundId: string, source: string) {
  await db.tx(async (t) => {
    const o = await t.one<Order>("update orders set status = 'refunded', refund_status = 'processed', refund_id = $2, refunded_at = now(), updated_at = now() where id = $1 and status = 'successful' returning *", [orderId, refundId]);
    if (!o) return;
    await t.query("update enrolments set status = 'revoked', note = 'Payment refunded', updated_at = now() where order_id = $1", [o.id]);
    await event(t, o.id, `refunded:${o.id}`, "refund.processed", source, { refund_id: refundId });
    await notifyUser(o.user_id, {
      event: "refund_processed", subject: `Refund processed: ${money(o.amount_paise)}`,
      body: `Your refund of ${money(o.amount_paise)} for ${o.course_title} has been processed and access to the course has ended. Banks usually take 5–7 working days to credit the amount.`,
      link: `/dashboard/payments/${o.id}`, cta: "View payment", dedupe: `refund:${o.id}`,
    }, t);
  });
}

export async function approveRefund(admin: User, orderId: string, reason: string, ip = "") {
  if (!gatewayReady()) throw new AppError("The payment gateway is not configured.", 503);
  const o = await db.one<Order>(
    `update orders set refund_status = 'processing', refund_reason = case when $2 = '' then refund_reason else $2 end, updated_at = now()
     where id = $1 and status = 'successful' and gateway = 'razorpay' and gateway_payment_id is not null and refund_status in ('none','requested','rejected') returning *`,
    [orderId, reason],
  );
  if (!o) throw new AppError("This payment cannot be refunded in its current state.");
  await audit(admin, "payment.refund", "order", o.id, { amount: o.amount_paise, reason }, ip);
  let r: { id: string; status: string };
  try {
    r = await gateway().refund(o.gateway_payment_id!, o.amount_paise, o.id);
  } catch (err) {
    await db.query("update orders set refund_status = 'requested' where id = $1 and refund_status = 'processing'", [o.id]);
    throw err;
  }
  await db.query("update orders set refund_id = $2 where id = $1", [o.id, r.id]);
  await event(db, o.id, `refund-init:${r.id}`, "refund.initiated", "admin", { refund_id: r.id });
  if (r.status === "processed") await markRefunded(o.id, r.id, "admin");
}

export async function rejectRefund(admin: User, orderId: string, reason: string, ip = "") {
  await db.tx(async (t) => {
    const o = await t.one<Order>("update orders set refund_status = 'rejected', updated_at = now() where id = $1 and refund_status = 'requested' returning *", [orderId]);
    if (!o) throw new AppError("There is no open refund request for this payment.");
    await event(t, o.id, `refund-rej:${o.id}:${Date.now()}`, "refund.rejected", "admin", { reason });
    await audit(admin, "payment.refund_reject", "order", o.id, { reason }, ip, t);
    await notifyUser(o.user_id, { event: "enquiry_reply", subject: "Update on your refund request", body: `We could not approve the refund for ${o.course_title}.\n\n${reason}`, link: `/dashboard/payments/${o.id}`, cta: "View payment" }, t);
  });
}
