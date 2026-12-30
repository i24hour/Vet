import { z } from "zod";
import { action, type Action } from "./define";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/monitor";
import * as pay from "@/lib/payments";
import { saveProgress } from "@/lib/learning";
import { saveAnswers, startAttempt } from "@/lib/exams";
import { id, optional, text } from "@/lib/validate";

const answers = z.record(z.string(), z.number().int().nullable());

export const studentActions: Record<string, Action> = {
  "checkout.coupon": action("user", z.object({ courseId: id, coupon: text(40, 1, "Coupon code") }), async (i, { user }) => {
    await rateLimit(`coupon:${user.id}`, 15, 600);
    const course = await db.one<{ price_paise: number }>("select price_paise from courses where id = $1 and status = 'published'", [i.courseId]);
    if (!course) throw new AppError("Course not found.", 404);
    const c = await pay.findCoupon(i.coupon, i.courseId);
    const discount = pay.discountFor(c, course.price_paise);
    return { code: c.code, discount, total: course.price_paise - discount };
  }),
  "checkout.start": action("user", z.object({ courseId: id, coupon: optional(40) }), async (i, { user }) => {
    await rateLimit(`checkout:${user.id}`, 15, 600);
    return { ...(await pay.startCheckout(user, i.courseId, i.coupon)) };
  }),
  "checkout.confirm": action("user", z.object({ orderId: id, paymentId: text(100), signature: text(200) }), async (i, { user }) => {
    await rateLimit(`confirm:${user.id}`, 20, 600);
    return { status: await pay.confirmCheckout(user.id, i.orderId, i.paymentId, i.signature) };
  }),
  "checkout.cancel": action("user", z.object({ orderId: id }), async (i, { user }) => {
    await rateLimit(`cancel:${user.id}`, 20, 600);
    return { status: await pay.cancelCheckout(user.id, i.orderId) };
  }),
  "checkout.check": action("user", z.object({ orderId: id }), async (i, { user }) => {
    await rateLimit(`check:${user.id}`, 15, 600);
    const status = await pay.checkOwnOrder(user.id, i.orderId);
    return { status, message: `Payment status: ${status}.` };
  }),
  "checkout.refund": action("user", z.object({ orderId: id, reason: text(1000, 10, "Reason") }), async (i, { user }) => {
    await pay.requestRefund(user, i.orderId, i.reason);
    return { message: "Your refund request has been submitted. We will review it and email you." };
  }),
  "lesson.progress": action("user", z.object({ lessonId: id, position: z.number().int().min(0).max(86400).optional(), completed: z.boolean().optional() }), async (i, { user }) => {
    await saveProgress(user, i.lessonId, i);
    return i.completed === undefined ? { ok: true } : { ok: true, message: i.completed ? "Lesson marked complete." : "Lesson marked incomplete." };
  }),
  "test.start": action("user", z.object({ testId: id }), async (i, { user }) => {
    await rateLimit(`test:${user.id}`, 30, 600);
    return { redirect: `/exam/${await startAttempt(user, i.testId)}` };
  }),
  "test.save": action("user", z.object({ attemptId: id, answers }), async (i, { user }) => saveAnswers(user.id, i.attemptId, i.answers, false)),
  "test.submit": action("user", z.object({ attemptId: id, answers }), async (i, { user }) => saveAnswers(user.id, i.attemptId, i.answers, true)),
};
