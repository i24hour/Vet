import { db, type Db } from "./db";
import { finalizeExpired } from "./exams";
import { dateTime } from "./format";
import { logError } from "./monitor";
import { flushOutbox, notifyCourse } from "./notify";
import { reconcileOrder } from "./payments";
import { gatewayReady } from "./razorpay";

/** Sends the "test available" notice once, when a published test opens. */
export async function announceTest(testId: string, q: Db = db) {
  const t = await q.one(
    `update tests set notified_at = now() where id = $1 and published and notified_at is null and kind <> 'quiz'
       and (available_from is null or available_from <= now()) and (available_until is null or available_until > now())
       and exists (select 1 from questions where test_id = $1) returning *`,
    [testId],
  );
  if (t) await notifyCourse(t.course_id, { event: "test_available", subject: `New test available: ${t.title}`, body: `${t.title} is now open. Duration: ${t.duration_minutes} minutes.${t.available_until ? ` Closes ${dateTime(t.available_until)}.` : ""}`, link: `/dashboard/tests/${t.id}`, cta: "Take the test", dedupe: `test:${t.id}` }, q);
}

export async function sendLiveReminders() {
  const due = await db.query(
    "update live_classes set reminder_sent_at = now() where status = 'scheduled' and reminder_sent_at is null and starts_at > now() and starts_at <= now() + interval '60 minutes' returning *",
  );
  for (const c of due) {
    await notifyCourse(c.course_id, { event: "live_reminder", subject: `Starting soon: ${c.title}`, body: `Your live class "${c.title}" starts at ${dateTime(c.starts_at)}. Join from your dashboard.`, link: "/dashboard/live", cta: "Go to live classes", dedupe: `remind:${c.id}:${+c.starts_at}` });
  }
  return due.length;
}

export async function runJobs() {
  const reminders = await sendLiveReminders();
  const tests = await db.query("select id from tests where published and notified_at is null and available_from <= now()");
  for (const t of tests) await announceTest(t.id);
  await finalizeExpired();

  let reconciled = 0;
  if (gatewayReady()) {
    const open = await db.query(
      "select id from orders where gateway_order_id is not null and status in ('pending','cancelled','failed') and created_at < now() - interval '10 minutes' and created_at > now() - interval '2 days' order by created_at desc limit 30",
    );
    for (const o of open) {
      try { if ((await reconcileOrder(o.id)) === "successful") reconciled++; } catch (err) { await logError("reconcile", err); }
    }
  }
  await db.query("update orders set status = 'cancelled', updated_at = now() where status = 'pending' and created_at < now() - interval '1 day'");

  let sent = 0;
  for (let i = 0; i < 8; i++) {
    const n = await flushOutbox(25);
    sent += n;
    if (n < 25) break;
  }
  await db.query("delete from sessions where expires_at < now()");
  await db.query("delete from auth_tokens where expires_at < now() - interval '7 days'");
  await db.query("delete from rate_limits where window_start < now() - interval '1 day'");
  await db.query("delete from files where status = 'uploading' and created_at < now() - interval '1 day'");
  await db.query("delete from error_logs where created_at < now() - interval '90 days'");
  await db.query("delete from outbox where status in ('sent','skipped') and created_at < now() - interval '180 days'");
  return { reminders, tests: tests.length, reconciled, sent };
}

/** Fallback for hosts without a scheduler: runs at most once every 10 minutes, triggered by site activity. */
export async function runJobsIfDue() {
  const claimed = await db.one(
    `insert into settings (key, value) values ('jobs_ran', 'true')
     on conflict (key) do update set updated_at = now() where settings.updated_at < now() - interval '10 minutes' returning key`,
  );
  if (claimed) await runJobs();
}
