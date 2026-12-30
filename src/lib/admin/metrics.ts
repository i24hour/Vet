import { db } from "@/lib/db";
import { INTEGRATION_LABELS, integrations } from "@/lib/config";
import { getSettings } from "@/lib/settings";
import { andCourses } from "./query";

export async function adminMetrics() {
  const monthStart = `date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'`;
  const [students, enrolments, revenue, payments, enquiries, courses, live, tests] = await Promise.all([
    db.one<{ n: number }>("select count(*)::int as n from users where role = 'student'"),
    db.one<{ n: number }>("select count(*)::int as n from enrolments e where e.status = 'active' and e.starts_at <= now() and (e.expires_at is null or e.expires_at > now())"),
    db.one<{ month: number; total: number }>(`select coalesce(sum(amount_paise) filter (where paid_at >= ${monthStart}),0)::bigint as month, coalesce(sum(amount_paise),0)::bigint as total from orders where status = 'successful'`),
    db.one<{ successful: number; pending: number; failed: number }>(
      `select count(*) filter (where status = 'successful')::int as successful, count(*) filter (where status = 'pending')::int as pending, count(*) filter (where status = 'failed')::int as failed from orders`,
    ),
    db.one<{ n: number }>("select count(*)::int as n from enquiries where status = 'new'"),
    db.one<{ n: number }>("select count(*)::int as n from courses where status = 'published'"),
    db.one<{ n: number }>("select count(*)::int as n from live_classes where status = 'scheduled' and starts_at > now()"),
    db.one<{ n: number }>("select count(*)::int as n from attempts where submitted_at is not null"),
  ]);
  return {
    students: students?.n ?? 0,
    enrolments: enrolments?.n ?? 0,
    revenueMonth: Number(revenue?.month ?? 0),
    revenueTotal: Number(revenue?.total ?? 0),
    successful: payments?.successful ?? 0,
    pending: payments?.pending ?? 0,
    failed: payments?.failed ?? 0,
    enquiries: enquiries?.n ?? 0,
    courses: courses?.n ?? 0,
    live: live?.n ?? 0,
    tests: tests?.n ?? 0,
  };
}

export async function setupChecklist() {
  const settings = await getSettings();
  const [prices, syllabi, refunds] = await Promise.all([
    db.one<{ n: number }>("select count(*)::int as n from courses where status <> 'archived' and not price_confirmed"),
    db.one<{ n: number }>("select count(*)::int as n from courses where status <> 'archived' and not syllabus_verified"),
    db.one<{ n: number }>("select count(*)::int as n from orders where refund_status in ('requested','processing')"),
  ]);
  const missingContact = !settings.contact_email || !settings.contact_phone;
  const missingIntegrations = (Object.entries(integrations) as [keyof typeof integrations, () => boolean][])
    .filter(([name, ready]) => !ready() && !INTEGRATION_LABELS[name].includes("optional"))
    .map(([name]) => INTEGRATION_LABELS[name]);
  return {
    unconfirmedPrices: prices?.n ?? 0,
    unverifiedSyllabi: syllabi?.n ?? 0,
    missingContact,
    missingIntegrations,
    pendingRefunds: refunds?.n ?? 0,
  };
}

export async function facultyCourses(ids: string[]) {
  if (!ids.length) return [];
  const params: unknown[] = [];
  const scope = andCourses(ids, "c.id", params);
  return db.query(
    `select c.id, c.title, c.status, c.price_confirmed, c.syllabus_verified,
       (select count(*) from enrolments e where e.course_id = c.id and e.status = 'active')::int as enrolments,
       (select count(*) from modules m where m.course_id = c.id)::int as modules
     from courses c where ${scope} order by c.title`,
    params,
  );
}
