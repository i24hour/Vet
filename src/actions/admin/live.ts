import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { assertManageCourse } from "@/lib/access";
import { AppError, notFoundError } from "@/lib/errors";
import { dateTime } from "@/lib/format";
import { audit } from "@/lib/monitor";
import { notifyCourse } from "@/lib/notify";
import { bool, httpsUrl, id, int, optional, optionalId, requiredDate, text } from "@/lib/validate";

export const liveAdminActions: Record<string, Action> = {
  "admin.live.save": action("content", z.object({
    id: optionalId, course_id: id, title: text(200, 2, "Title"), description: optional(4000),
    starts_at: requiredDate, duration_minutes: int(15, 480, "Duration"), meeting_url: z.union([z.literal(""), httpsUrl]).optional().default(""),
    notify: bool,
  }), async (i, { user, ip }) => {
    await assertManageCourse(user, i.course_id);
    if (i.id) {
      const existing = await db.one<{ course_id: string; starts_at: Date; status: string }>("select course_id, starts_at, status from live_classes where id = $1", [i.id]);
      if (!existing) throw notFoundError("Live class not found.");
      await assertManageCourse(user, existing.course_id);
      if (existing.status === "cancelled") throw new AppError("A cancelled class cannot be edited. Schedule a new class instead.");
      const timeChanged = +new Date(existing.starts_at) !== +i.starts_at;
      await db.query(
        `update live_classes set course_id=$2, title=$3, description=$4, starts_at=$5, duration_minutes=$6, meeting_url=$7,
           reminder_sent_at = case when $8 then null else reminder_sent_at end, updated_at=now() where id=$1`,
        [i.id, i.course_id, i.title, i.description, i.starts_at, i.duration_minutes, i.meeting_url, timeChanged],
      );
      await notifyCourse(i.course_id, {
        event: "live_update", subject: `Live class updated: ${i.title}`,
        body: `"${i.title}" is now scheduled for ${dateTime(i.starts_at)}. Join from your dashboard when the class opens. The meeting link is not included in this email.`,
        link: "/dashboard/live", cta: "View live classes",
      });
      await audit(user, "live.update", "live_class", i.id, { time_changed: timeChanged }, ip);
      return { message: "Live class updated. Enrolled students were notified without the meeting link.", redirect: "/admin/live" };
    }
    const row = await db.one<{ id: string }>(
      `insert into live_classes (course_id, title, description, starts_at, duration_minutes, meeting_url)
       values ($1,$2,$3,$4,$5,$6) returning id`,
      [i.course_id, i.title, i.description, i.starts_at, i.duration_minutes, i.meeting_url],
    );
    if (i.notify) {
      await notifyCourse(i.course_id, {
        event: "live_class", subject: `Live class scheduled: ${i.title}`,
        body: `"${i.title}" is scheduled for ${dateTime(i.starts_at)}. Join from your dashboard when the class opens. The meeting link is not included in this email.`,
        link: "/dashboard/live", cta: "View live classes",
      });
    }
    await audit(user, "live.create", "live_class", row!.id, { notify: i.notify }, ip);
    return { message: i.notify ? "Live class scheduled and students notified." : "Live class scheduled.", redirect: "/admin/live" };
  }),
  "admin.live.cancel": action("content", z.object({ id }), async (i, { user, ip }) => {
    const row = await db.one<{ course_id: string; title: string; starts_at: Date; status: string }>(
      "select course_id, title, starts_at, status from live_classes where id = $1",
      [i.id],
    );
    if (!row) throw notFoundError("Live class not found.");
    await assertManageCourse(user, row.course_id);
    if (row.status === "cancelled") throw new AppError("This class is already cancelled.");
    await db.query("update live_classes set status = 'cancelled', updated_at = now() where id = $1", [i.id]);
    await notifyCourse(row.course_id, {
      event: "live_update", subject: `Live class cancelled: ${row.title}`,
      body: `"${row.title}" scheduled for ${dateTime(row.starts_at)} has been cancelled.`,
      link: "/dashboard/live", cta: "View live classes",
    });
    await audit(user, "live.cancel", "live_class", i.id, {}, ip);
    return { message: "Live class cancelled and students notified." };
  }),
};
