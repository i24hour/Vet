import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import * as auth from "@/lib/auth";
import { hmac } from "@/lib/crypto";
import { assertLessonAccess, canManageCourse, hasEnrolment } from "@/lib/access";
import { enquirySchema, submitEnquiry } from "@/lib/enquiries";
import { buildPaper, evaluate, publicPaper, saveAnswers, startAttempt, getAttempt } from "@/lib/exams";
import { safePath } from "@/lib/format";
import { runJobs } from "@/lib/jobs";
import { joinLink, listCourses, myCourses, myLiveClasses, performance, saveProgress } from "@/lib/learning";
import { importLegacy } from "@/lib/legacy";
import { flushOutbox } from "@/lib/notify";
import * as pay from "@/lib/payments";
import { setGatewayForTests, type GatewayPayment } from "@/lib/razorpay";
import { beginUpload, canReadFile, checkFileSignature, finishUpload, putChunk, readRange, signedFileUrl, videoSource } from "@/lib/storage";
import { mobile, requiredDate, rupeesToPaise } from "@/lib/validate";

process.env.RAZORPAY_KEY_ID = "rzp_test_unit";
process.env.RAZORPAY_KEY_SECRET = "unit-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "unit-webhook";
process.env.ADMIN_NOTIFY_EMAIL = "admin@example.test";

const payments = new Map<string, GatewayPayment>();
let seq = 0;
setGatewayForTests({
  createOrder: async (i) => ({ id: `order_${++seq}`, amount: i.amount }),
  fetchPayment: async (id) => payments.get(id)!,
  capture: async (id) => { const p = { ...payments.get(id)!, status: "captured" as const }; payments.set(id, p); return p; },
  orderPayments: async (o) => [...payments.values()].filter((p) => p.order_id === o),
  refund: async () => ({ id: `rfnd_${++seq}`, status: "processed" }),
});

let n = 0;
const student = () => auth.register({ full_name: "Test Student", email: `s${++n}@example.test`, mobile: `98765${String(10000 + n)}`, password: "passw0rd!", college: "", interest: "Anatomy" });
let course: any, paidLesson: string, freeLesson: string;

async function order(u: auth.User, coupon = "") {
  const r = await pay.startCheckout(u, course.id, coupon);
  if (r.kind !== "gateway") throw new Error("expected gateway");
  return r;
}
function gwPay(o: { gatewayOrderId: string; amount: number }, status: GatewayPayment["status"] = "captured", amount = o.amount) {
  const p: GatewayPayment = { id: `pay_${++seq}`, order_id: o.gatewayOrderId, amount, currency: "INR", status, method: "upi", error_description: status === "failed" ? "Declined" : null };
  payments.set(p.id, p);
  return p;
}
const hook = (event: string, p: GatewayPayment, id = `evt_${++seq}`) => {
  const raw = JSON.stringify({ event, payload: { payment: { entity: p } } });
  return pay.handleWebhook(raw, hmac("unit-webhook", raw), id);
};

beforeAll(async () => {
  course = (await listCourses())[0];
  const lessons = await db.query("select l.id, l.is_preview from lessons l join chapters c on c.id = l.chapter_id join modules m on m.id = c.module_id where m.course_id = $1", [course.id]);
  paidLesson = lessons.find((l) => !l.is_preview)!.id;
  freeLesson = lessons.find((l) => l.is_preview)!.id;
});

describe("validation", () => {
  it("normalises inputs", () => {
    expect(mobile.parse("+91 98765-43210")).toBe("9876543210");
    expect(mobile.safeParse("12345").success).toBe(false);
    expect(rupeesToPaise.parse("899.50")).toBe(89950);
    expect(requiredDate.parse("2027-01-01T10:00").toISOString()).toBe("2027-01-01T04:30:00.000Z");
    expect(safePath("//evil.com")).toBe("/dashboard");
    expect(safePath("/\\evil.com")).toBe("/dashboard");
  });
});

describe("auth", () => {
  it("registers, logs in, verifies and resets", async () => {
    const u = await student();
    await expect(auth.login(u.email, "wrong", "1.1.1.1")).rejects.toThrow();
    expect((await auth.login(u.email, "passw0rd!", "1.1.1.1")).id).toBe(u.id);
    const tokenFor = async (event: string) => new URL((await db.one("select payload from outbox where recipient = $1 and event = $2", [u.email, event]))!.payload.url).searchParams.get("token")!;
    const v = await tokenFor("verify_email");
    await auth.verifyEmail(v);
    await expect(auth.verifyEmail(v)).rejects.toThrow();
    const s = await auth.createSession(u.id);
    expect((await auth.userFromToken(s))?.id).toBe(u.id);
    await auth.requestPasswordReset(u.email, "1.1.1.1");
    await auth.resetPassword(await tokenFor("password_reset"), "newpassw0rd");
    expect(await auth.userFromToken(s)).toBeNull();
    await expect(auth.login(u.email, "newpassw0rd", "1.1.1.1")).resolves.toBeTruthy();
  });
  it("rate limits repeated failures", async () => {
    for (let i = 0; i < 8; i++) await auth.login("nobody@example.test", "x", "2.2.2.2").catch(() => 0);
    await expect(auth.login("nobody@example.test", "x", "2.2.2.2")).rejects.toThrow(/Too many/);
  });
});

describe("payments", () => {
  it("refuses checkout until the price is confirmed", async () => {
    expect(await listCourses()).toHaveLength(8);
    await expect(pay.startCheckout(await student(), course.id)).rejects.toThrow(/not opened/);
    await db.query("update courses set price_confirmed = true where id = $1", [course.id]);
  });
  it("rejects forged signatures and mismatched amounts", async () => {
    const u = await student();
    const o = await order(u);
    expect((await order(u)).orderId).toBe(o.orderId);
    const p = gwPay(o);
    await expect(pay.confirmCheckout(u.id, o.orderId, p.id, "forged")).rejects.toThrow();
    await expect(pay.handleWebhook("{}", "forged", "x")).rejects.toThrow();
    await expect(pay.applyPayment({ ...p, amount: 100 }, "test")).rejects.toThrow(/amount/);
    expect(await hasEnrolment(u.id, course.id)).toBe(false);
  });
  it("enrols exactly once across checkout and webhooks", async () => {
    const u = await student();
    await db.query("insert into coupons (code, kind, value) values ('TEN','percent',10)");
    const o = await order(u, "ten");
    expect(o.amount).toBe(course.price_paise - Math.round(course.price_paise / 10));
    const p = gwPay(o, "authorized");
    expect(await pay.confirmCheckout(u.id, o.orderId, p.id, hmac("unit-secret", `${o.gatewayOrderId}|${p.id}`))).toBe("successful");
    const captured = payments.get(p.id)!;
    expect(await hook("payment.captured", captured, "same")).toBe("ok");
    expect(await hook("payment.captured", captured, "same")).toBe("duplicate");
    expect(await db.query("select 1 from enrolments where user_id = $1", [u.id])).toHaveLength(1);
    expect((await db.one("select used_count from coupons where code='TEN'"))!.used_count).toBe(1);
    expect((await db.one("select receipt_no from orders where id=$1", [o.orderId]))!.receipt_no).toMatch(/^TOP-/);
    await expect(pay.startCheckout(u, course.id)).rejects.toThrow(/already enrolled/);

    await pay.requestRefund(u, o.orderId, "Changed my plans");
    await pay.approveRefund(u, o.orderId, "");
    expect(await hasEnrolment(u.id, course.id)).toBe(false);
  });
  it("handles failure, cancellation and late capture", async () => {
    const u = await student();
    const o = await order(u);
    await hook("payment.failed", gwPay(o, "failed"));
    expect((await db.one("select status from orders where id=$1", [o.orderId]))!.status).toBe("failed");
    const o2 = await order(u);
    expect(await pay.cancelCheckout(u.id, o2.orderId)).toBe("cancelled");
    await hook("order.paid", gwPay(o2));
    expect(await hasEnrolment(u.id, course.id)).toBe(true);
  });
});

describe("learning", () => {
  it("enforces access, expiry and progress", async () => {
    const u = await student();
    await expect(assertLessonAccess(null, freeLesson)).resolves.toBeTruthy();
    await expect(assertLessonAccess(u, paidLesson)).rejects.toThrow();
    await expect(saveProgress(u, paidLesson, { completed: true })).rejects.toThrow();
    await pay.grantEnrolment(db, { userId: u.id, courseId: course.id, days: 30, source: "manual" });
    const all = await db.query("select l.id from lessons l join chapters c on c.id = l.chapter_id join modules m on m.id = c.module_id where m.course_id = $1", [course.id]);
    await saveProgress(u, paidLesson, { position: 42 });
    for (const l of all) await saveProgress(u, l.id, { completed: true });
    const [mine] = await myCourses(u.id);
    expect(mine.progress).toBe(100);
    expect(mine.certificate_no).toBeTruthy();
    await db.query("update enrolments set expires_at = now() - interval '1 minute' where user_id = $1", [u.id]);
    await expect(assertLessonAccess(u, paidLesson)).rejects.toThrow();
  });
  it("protects files and live links", async () => {
    const admin = { ...(await student()), role: "admin" as const };
    const u = await student();
    const data = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(100, 7)]);
    const up = await beginUpload(admin, { name: "a.mp4", mime: "video/mp4", size: data.length, visibility: "private" });
    await expect(putChunk(admin, up.id, 0, Buffer.alloc(data.length))).rejects.toThrow();
    await putChunk(admin, up.id, 0, data);
    await finishUpload(admin, up.id);
    await db.query("update lessons set video_provider='file', video_ref=$2 where id=$1", [paidLesson, up.id]);
    const f = (await db.one<any>("select * from files where id=$1", [up.id]))!;
    expect(await canReadFile(u, f)).toBe(false);
    expect((await readRange(up.id, 4, 7)).toString()).toBe("ftyp");
    const q = new URL(await signedFileUrl(up.id, u.id), "http://x").searchParams;
    expect(await checkFileSignature(up.id, u.id, q.get("exp")!, q.get("dl")!, q.get("sig")!)).toBe(true);
    expect(await checkFileSignature(up.id, admin.id, q.get("exp")!, q.get("dl")!, q.get("sig")!)).toBe(false);
    expect((await videoSource({ video_provider: "file", video_ref: up.id, video_low_ref: "" }, u.id))?.kind).toBe("file");

    const lc = (await db.one("insert into live_classes (course_id, title, starts_at, meeting_url) values ($1,'Doubts', now() + interval '5 minutes','https://meet.google.com/abc') returning id", [course.id]))!;
    await expect(joinLink(u, lc.id)).rejects.toThrow();
    await pay.grantEnrolment(db, { userId: u.id, courseId: course.id, days: null, source: "manual" });
    expect(await canReadFile(u, f)).toBe(true);
    expect(await joinLink(u, lc.id)).toContain("meet.google.com");
    expect(JSON.stringify(await myLiveClasses(u.id))).not.toContain("meet.google.com");
    expect(await canManageCourse({ id: u.id, role: "faculty" }, course.id)).toBe(false);
    expect((await runJobs()).reminders).toBe(1);
  });
});

describe("exams", () => {
  it("scores with negative marking and keeps answers through shuffling", () => {
    const test: any = { marks_correct: 4, negative_marks: 1, shuffle_questions: true, shuffle_options: true, subject: "A" };
    const qs = [0, 1, 2].map((i) => ({ id: `q${i}`, prompt: "?", options: ["a", "b", "c", "d", "e"], correct_index: i, explanation: "", subject: i ? "B" : "", marks: null, negative_marks: null }));
    const paper = buildPaper(test, qs);
    for (const p of paper) expect(p.options[p.correct]).toBe("abc"[Number(p.id[1])]);
    const r = evaluate(paper, { [paper[0].id]: paper[0].correct, [paper[1].id]: (paper[1].correct + 1) % 5 });
    expect(r).toMatchObject({ score: 3, max: 12, correct: 1, incorrect: 1, unattempted: 1 });
    expect(JSON.stringify(publicPaper(paper))).not.toContain("correct");
  });
  it("runs an attempt and auto-submits after the deadline", async () => {
    const u = await student();
    const locked = (await db.one("select id from tests where course_id = $1", [course.id]))!;
    await expect(startAttempt(u, locked.id)).rejects.toThrow();
    const free = (await db.one("select id from tests where course_id is null"))!;
    const id = await startAttempt(u, free.id);
    expect(await startAttempt(u, free.id)).toBe(id);
    const { attempt } = (await getAttempt(u.id, id))!;
    const q = attempt.paper[0];
    await saveAnswers(u.id, id, { [q.id]: q.correct }, false);
    await db.query("update attempts set deadline_at = now() - interval '1 minute' where id = $1", [id]);
    await saveAnswers(u.id, id, {}, true);
    const done = (await getAttempt(u.id, id))!.attempt;
    expect(done.auto_submitted).toBe(true);
    expect(done.score).toBe(q.marks);
    expect((await performance(u.id)).accuracy).toBe(100);
  });
});

describe("enquiries and legacy import", () => {
  it("stores enquiries and queues notifications", async () => {
    const input = enquirySchema.parse({ name: "Asha", mobile: "9123456780", email: "asha@example.test", course_id: course.id, message: "Is this suitable?" });
    const r = await submitEnquiry(input, null, "3.3.3.3");
    expect(r.ref_no).toMatch(/^ENQ-/);
    expect(await db.query("select 1 from outbox where recipient in ('asha@example.test') or (recipient='admin@example.test' and event='admin_enquiry')")).toHaveLength(2);
    await expect(submitEnquiry({ ...input, website: "spam" }, null, "3.3.3.3")).rejects.toThrow();
    await flushOutbox();
  });
  it("merges duplicate LPM records without losing data", async () => {
    const data = {
      courses: [{ id: 4, title: "Livestock Production & Management", price: 599, syllabus: ["Extra legacy topic"] }, { id: 9, title: "LPM", price: 599 }],
      students: [{ id: 1, name: "Old", email: "old@example.test" }, { id: 2, name: "Older", email: "older@example.test" }],
      payments: [{ id: 1, student_id: 1, course_id: 4, amount: 599, status: "successful" }],
      enrolments: [{ student_id: 1, course_id: 4, payment_id: 1 }, { student_id: 1, course_id: 9 }, { student_id: 2, course_id: 9 }],
    };
    expect((await importLegacy(data)).merged).toBe(2);
    expect((await importLegacy(data)).merged).toBe(0);
    const lpm = (await db.one("select * from courses where title = 'Livestock Production and Management'"))!;
    expect(lpm.syllabus).toContain("Extra legacy topic");
    expect(await db.query("select 1 from enrolments where course_id = $1", [lpm.id])).toHaveLength(2);
    expect(await db.query("select 1 from enrolments where source = 'legacy'")).toHaveLength(3);
    expect(await db.query("select 1 from orders where course_id = $1 and gateway = 'legacy'", [lpm.id])).toHaveLength(1);
    expect(await listCourses()).toHaveLength(8);
  });
});
