import nodemailer from "nodemailer";
import { db, type Db } from "./db";
import { BRAND, BRAND_SHORT, devMailbox, env, integrations, siteUrl } from "./config";
import { adminRecipients } from "./settings";
import { logError } from "./monitor";

export type NotifyEvent =
  | "registration" | "verify_email" | "password_reset" | "enquiry_received" | "enquiry_reply"
  | "payment_success" | "payment_failed" | "refund_processed" | "enrolment" | "enrolment_updated"
  | "live_class" | "live_reminder" | "live_update" | "test_available" | "announcement"
  | "admin_registration" | "admin_enquiry" | "admin_support" | "admin_payment_success" | "admin_payment_failed" | "admin_refund_request";

const CRITICAL: NotifyEvent[] = ["verify_email", "password_reset", "payment_success", "payment_failed", "refund_processed", "enrolment", "registration"];

export interface Message {
  event: NotifyEvent;
  subject: string;
  body: string;
  link?: string;
  cta?: string;
  sensitive?: boolean;
  dedupe?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function absolute(link?: string) {
  if (!link) return "";
  return link.startsWith("/") ? siteUrl() + link : link;
}

export function renderEmail(subject: string, body: string, url = "", cta = "Open") {
  const paras = body.split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;line-height:1.6">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const button = url
    ? `<p style="margin:24px 0"><a href="${esc(url)}" style="background:#147D80;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block">${esc(cta)}</a></p>`
    : "";
  return `<div style="background:#F5F7FA;padding:24px 12px;font-family:Arial,sans-serif;color:#263548"><div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e3e7ee;border-radius:8px;overflow:hidden"><div style="background:#101B2D;padding:20px 28px;border-bottom:3px solid #D9AD55"><div style="color:#fff;font-size:20px;letter-spacing:3px;font-weight:700">${BRAND_SHORT}</div><div style="color:#D9AD55;font-size:12px;margin-top:4px">Veterinary &amp; Animal Science Academy</div></div><div style="padding:28px"><h1 style="font-size:20px;color:#101B2D;margin:0 0 18px">${esc(subject)}</h1>${paras}${button}</div><div style="padding:16px 28px;background:#F5F7FA;font-size:12px;color:#5b6878">${esc(BRAND)} · Learn. Practise. Prepare. Excel.</div></div></div>`;
}

export async function queueEmail(to: string, m: Message, q: Db = db) {
  if (!to) return;
  await q.query(
    `insert into outbox (channel, event, recipient, subject, body, payload, sensitive, dedupe_key)
     values ('email',$1,$2,$3,$4,$5::jsonb,$6,$7) on conflict (dedupe_key) do nothing`,
    [m.event, to, m.subject, m.body, JSON.stringify({ url: absolute(m.link), cta: m.cta ?? "Open" }), !!m.sensitive, m.dedupe ? `email:${m.dedupe}:${to}` : null],
  );
}

function whatsappTemplate(event: NotifyEvent): string {
  try {
    const map = JSON.parse(env("WHATSAPP_TEMPLATES") || "{}") as Record<string, string>;
    return map[event] || map["*"] || "";
  } catch {
    return "";
  }
}

/** Official WhatsApp Business Cloud API only, using pre-approved templates. */
export async function queueWhatsApp(to: string, m: Message, q: Db = db) {
  if (!to || !integrations.whatsapp() || m.sensitive) return;
  const template = whatsappTemplate(m.event);
  if (!template) return;
  const digits = to.replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  await q.query(
    `insert into outbox (channel, event, recipient, subject, body, payload, dedupe_key)
     values ('whatsapp',$1,$2,$3,$4,$5::jsonb,$6) on conflict (dedupe_key) do nothing`,
    [m.event, number, m.subject, m.body, JSON.stringify({ template }), m.dedupe ? `wa:${m.dedupe}:${number}` : null],
  );
}

interface Recipient { id: string; email: string; mobile: string; email_notifications: boolean; whatsapp_opt_in: boolean }

export async function notifyUser(userId: string, m: Message, q: Db = db, inApp = true) {
  const u = await q.one<Recipient>("select id, email, mobile, email_notifications, whatsapp_opt_in from users where id = $1 and status = 'active'", [userId]);
  if (u) await deliver(u, m, q, inApp);
}

async function deliver(u: Recipient, m: Message, q: Db, inApp: boolean) {
  if (inApp && !m.sensitive) {
    await q.query("insert into notifications (user_id, title, body, link) values ($1,$2,$3,$4)", [u.id, m.subject, m.body.slice(0, 500), m.link ?? ""]);
  }
  if (u.email_notifications || CRITICAL.includes(m.event)) await queueEmail(u.email, m, q);
  if (u.whatsapp_opt_in) await queueWhatsApp(u.mobile, m, q);
}

/** Notify every student with active access to a course, or all students when courseId is null. */
export async function notifyCourse(courseId: string | null, m: Message, q: Db = db): Promise<number> {
  const where = courseId
    ? `u.status = 'active' and exists (select 1 from enrolments e where e.user_id = u.id and e.course_id = $1 and e.status = 'active' and (e.expires_at is null or e.expires_at > now()))`
    : `u.status = 'active' and u.role = 'student' and $1::uuid is null`;
  const rows = await q.query(
    `insert into notifications (user_id, title, body, link) select u.id, $2, $3, $4 from users u where ${where} returning id`,
    [courseId, m.subject, m.body.slice(0, 500), m.link ?? ""],
  );
  await q.query(
    `insert into outbox (channel, event, recipient, subject, body, payload, dedupe_key)
     select 'email', $2, u.email, $3, $4, $5::jsonb, case when $6::text is null then null else 'email:' || $6 || ':' || u.email end
     from users u where ${where} and u.email_notifications on conflict (dedupe_key) do nothing`,
    [courseId, m.event, m.subject, m.body, JSON.stringify({ url: absolute(m.link), cta: m.cta ?? "Open" }), m.dedupe ?? null],
  );
  if (integrations.whatsapp() && whatsappTemplate(m.event)) {
    const users = await q.query<{ mobile: string }>(`select u.mobile from users u where ${where} and u.whatsapp_opt_in`, [courseId]);
    for (const u of users) await queueWhatsApp(u.mobile, m, q);
  }
  return rows.length;
}

export async function notifyAdmins(m: Message, q: Db = db) {
  const { emails, whatsapp } = await adminRecipients(q);
  for (const e of emails) await queueEmail(e, m, q);
  if (whatsapp) await queueWhatsApp(whatsapp, m, q);
}

interface OutboxRow { id: string; channel: "email" | "whatsapp"; recipient: string; subject: string; body: string; payload: any; attempts: number; sensitive: boolean }

async function sendEmail(r: OutboxRow) {
  const html = renderEmail(r.subject, r.body, r.payload.url, r.payload.cta);
  const plain = r.payload.url ? `${r.body}\n\n${r.payload.cta}: ${r.payload.url}` : r.body;
  if (env("RESEND_API_KEY")) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env("RESEND_API_KEY")}`, "content-type": "application/json", "idempotency-key": r.id },
      body: JSON.stringify({ from: env("EMAIL_FROM"), to: [r.recipient], subject: r.subject, html, text: plain }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Resend responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return;
  }
  const port = Number(env("SMTP_PORT") || 587);
  const transport = nodemailer.createTransport({
    host: env("SMTP_HOST"), port, secure: port === 465,
    auth: env("SMTP_USER") ? { user: env("SMTP_USER"), pass: env("SMTP_PASS") } : undefined,
    connectionTimeout: 10000, socketTimeout: 15000,
  });
  await transport.sendMail({ from: env("EMAIL_FROM"), to: r.recipient, subject: r.subject, html, text: plain });
}

async function sendWhatsApp(r: OutboxRow) {
  const clean = (s: string) => s.replace(/\s+/g, " ").slice(0, 300);
  const res = await fetch(`https://graph.facebook.com/${env("WHATSAPP_API_VERSION") || "v23.0"}/${encodeURIComponent(env("WHATSAPP_PHONE_NUMBER_ID"))}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${env("WHATSAPP_TOKEN")}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: r.recipient, type: "template",
      template: {
        name: r.payload.template, language: { code: env("WHATSAPP_TEMPLATE_LANG") || "en" },
        components: [{ type: "body", parameters: [{ type: "text", text: clean(r.subject) }, { type: "text", text: clean(r.body) }] }],
      },
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`WhatsApp API responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Sends due messages. Safe to run concurrently. */
export async function flushOutbox(limit = 25): Promise<number> {
  if (!integrations.email()) {
    // Keep a record that the message was generated but not delivered.
    await db.query(
      `update outbox set status = 'skipped', last_error = 'Email provider is not configured',
         payload = case when sensitive and not $1 then '{}'::jsonb else payload end
       where channel = 'email' and status = 'queued'`,
      [devMailbox()],
    );
  }
  await db.query("update outbox set status = 'queued' where status = 'sending' and next_attempt_at < now() - interval '10 minutes'");
  const batch = await db.query<OutboxRow>(
    `update outbox set status = 'sending', attempts = attempts + 1, next_attempt_at = now()
     where id in (select id from outbox where status = 'queued' and next_attempt_at <= now() order by created_at limit $1 for update skip locked)
     returning id, channel, recipient, subject, body, payload, attempts, sensitive`,
    [limit],
  );
  let sent = 0;
  for (const r of batch) {
    try {
      if (r.channel === "email") await sendEmail(r);
      else await sendWhatsApp(r);
      sent++;
      await db.query(
        "update outbox set status = 'sent', sent_at = now(), last_error = '', payload = case when sensitive then '{}'::jsonb else payload end where id = $1",
        [r.id],
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const giveUp = r.attempts >= 5;
      await db.query(
        `update outbox set status = $2, last_error = $3, next_attempt_at = now() + make_interval(mins => $4),
           payload = case when sensitive and $2 = 'failed' then '{}'::jsonb else payload end where id = $1`,
        [r.id, giveUp ? "failed" : "queued", msg.slice(0, 300), r.attempts * r.attempts * 2],
      );
      if (giveUp) await logError("outbox", err);
    }
  }
  return sent;
}
