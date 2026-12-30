import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { sendPasswordReset } from "@/lib/auth";
import { AppError, notFoundError } from "@/lib/errors";
import { date, validity } from "@/lib/format";
import { audit } from "@/lib/monitor";
import { notifyUser } from "@/lib/notify";
import { grantEnrolment } from "@/lib/payments";
import { id, int, optional } from "@/lib/validate";

async function student(userId: string) {
  const u = await db.one<{ id: string; full_name: string; email: string; role: string; status: string }>(
    "select id, full_name, email, role, status from users where id = $1",
    [userId],
  );
  if (!u) throw notFoundError("Student not found.");
  if (u.role !== "student") throw new AppError("Staff accounts cannot be modified from the student directory.");
  return u;
}

export const studentAdminActions: Record<string, Action> = {
  "admin.student.enrol": action("students", z.object({
    user_id: id, course_id: id, days: z.union([z.literal(""), z.null(), int(1, 36500, "Days")]).optional().transform((v) => (v === "" || v == null ? null : v)),
    note: optional(500),
  }), async (i, { user, ip }) => {
    const s = await student(i.user_id);
    const course = await db.one<{ id: string; title: string; slug: string; validity_days: number | null }>(
      "select id, title, slug, validity_days from courses where id = $1",
      [i.course_id],
    );
    if (!course) throw notFoundError("Course not found.");
    const days = i.days ?? course.validity_days;
    const e = await db.tx(async (t) => {
      const row = await grantEnrolment(t, { userId: s.id, courseId: course.id, days, source: "manual", grantedBy: user.id, note: i.note });
      await notifyUser(s.id, {
        event: "enrolment", subject: `You are enrolled in ${course.title}`,
        body: `An administrator enrolled you in ${course.title}.\n${row.expires_at ? `Access is valid until ${date(row.expires_at)}.` : "You have lifetime access."}\nValidity: ${validity(days)}`,
        link: `/learn/${course.slug}`, cta: "Start learning",
      }, t);
      await audit(user, "student.enrol", "user", s.id, { course_id: course.id, days }, ip, t);
      return row;
    });
    return { message: `Enrolment granted${e.expires_at ? ` until ${date(e.expires_at)}` : " with lifetime access"}.` };
  }),

  "admin.student.extend": action("students", z.object({
    user_id: id, course_id: id, days: int(1, 36500, "Days"),
  }), async (i, { user, ip }) => {
    await student(i.user_id);
    const row = await db.one(
      `update enrolments set status = 'active',
         expires_at = case when expires_at is null then null else greatest(expires_at, now()) + make_interval(days => $3) end,
         updated_at = now()
       where user_id = $1 and course_id = $2 returning id, expires_at`,
      [i.user_id, i.course_id, i.days],
    );
    if (!row) throw notFoundError("Enrolment not found.");
    await notifyUser(i.user_id, {
      event: "enrolment_updated", subject: "Your course access was extended",
      body: row.expires_at ? `Your access now lasts until ${date(row.expires_at)}.` : "You have lifetime access to this course.",
      link: "/dashboard", cta: "Open dashboard",
    });
    await audit(user, "student.extend", "enrolment", row.id, { days: i.days }, ip);
    return { message: row.expires_at ? `Access extended until ${date(row.expires_at)}.` : "This enrolment has lifetime access." };
  }),

  "admin.student.revoke": action("students", z.object({ user_id: id, course_id: id, note: optional(500) }), async (i, { user, ip }) => {
    await student(i.user_id);
    const row = await db.one("update enrolments set status = 'revoked', note = $3, updated_at = now() where user_id = $1 and course_id = $2 returning id", [i.user_id, i.course_id, i.note || "Access revoked by administrator"]);
    if (!row) throw notFoundError("Enrolment not found.");
    await audit(user, "student.revoke", "enrolment", row.id, {}, ip);
    return { message: "Access revoked." };
  }),
  "admin.student.restore": action("students", z.object({ user_id: id, course_id: id }), async (i, { user, ip }) => {
    await student(i.user_id);
    const row = await db.one("update enrolments set status = 'active', updated_at = now() where user_id = $1 and course_id = $2 returning id", [i.user_id, i.course_id]);
    if (!row) throw notFoundError("Enrolment not found.");
    await audit(user, "student.restore", "enrolment", row.id, {}, ip);
    return { message: "Access restored." };
  }),
  "admin.student.suspend": action("students", z.object({ id }), async (i, { user, ip }) => {
    const s = await student(i.id);
    await db.query("update users set status = 'suspended', updated_at = now() where id = $1", [s.id]);
    await db.query("delete from sessions where user_id = $1", [s.id]);
    await audit(user, "student.suspend", "user", s.id, {}, ip);
    return { message: "Student suspended and signed out." };
  }),
  "admin.student.reactivate": action("students", z.object({ id }), async (i, { user, ip }) => {
    const s = await student(i.id);
    await db.query("update users set status = 'active', updated_at = now() where id = $1", [s.id]);
    await audit(user, "student.reactivate", "user", s.id, {}, ip);
    return { message: "Student reactivated." };
  }),
  "admin.student.verifyEmail": action("students", z.object({ id }), async (i, { user, ip }) => {
    const s = await student(i.id);
    await db.query("update users set email_verified_at = coalesce(email_verified_at, now()), updated_at = now() where id = $1", [s.id]);
    await audit(user, "student.verify_email", "user", s.id, {}, ip);
    return { message: "Email marked as verified." };
  }),
  "admin.student.resetPassword": action("students", z.object({ id }), async (i, { user, ip }) => {
    const s = await student(i.id);
    if (s.status !== "active") throw new AppError("Reactivate the account before sending a reset link.");
    await sendPasswordReset(s, 24);
    await audit(user, "student.reset_password", "user", s.id, {}, ip);
    return { message: "Password reset email queued." };
  }),
};
