import { z } from "zod";
import { db } from "./db";
import { randomToken } from "./crypto";
import { slugify } from "./format";
import { mergeCourses } from "./merge";

const idish = z.union([z.string(), z.number()]).transform(String);
export const legacySchema = z.object({
  courses: z.array(z.object({ id: idish, title: z.string().min(1), price: z.number().default(0), description: z.string().default(""), syllabus: z.array(z.string()).default([]), features: z.array(z.string()).default([]), validity_days: z.number().int().positive().nullable().default(null) })),
  students: z.array(z.object({ id: idish, name: z.string(), email: z.email(), mobile: z.string().default(""), college: z.string().default("") })).default([]),
  payments: z.array(z.object({ id: idish, student_id: idish, course_id: idish, amount: z.number(), status: z.enum(["pending", "successful", "failed", "cancelled", "refunded"]), transaction_id: z.string().optional(), paid_at: z.string().optional() })).default([]),
  enrolments: z.array(z.object({ student_id: idish, course_id: idish, payment_id: idish.optional(), starts_at: z.string().optional(), expires_at: z.string().nullable().optional() })).default([]),
});

const ALIASES: [RegExp, string][] = [[/\blpm\b|livestock production/, "livestock production and management"]];
export function canonicalTitle(title: string) {
  const t = title.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
  return ALIASES.find(([re]) => re.test(t))?.[1] ?? t;
}

/**
 * Imports records from a previous system. Courses whose titles match an existing course
 * (including duplicate LPM records) are merged into it, keeping all related data. Re-running is safe.
 */
export async function importLegacy(raw: unknown) {
  const data = legacySchema.parse(raw);
  const courseMap = new Map<string, string>();
  const toMerge: [string, string][] = [];
  const existing = await db.query("select id, title, legacy_id, merged_into from courses");

  for (const c of data.courses) {
    const prior = existing.find((e) => e.legacy_id === c.id);
    if (prior) { courseMap.set(c.id, prior.merged_into ?? prior.id); continue; }
    const target = existing.find((e) => !e.merged_into && canonicalTitle(e.title) === canonicalTitle(c.title));
    const row = (await db.one(
      `insert into courses (slug, title, price_paise, description, syllabus, features, validity_days, legacy_id, status) values ($1,$2,$3,$4,$5,$6,$7,$8,'draft') returning id, title, legacy_id, merged_into`,
      [`${slugify(c.title)}-${slugify(c.id)}`, c.title, Math.round(c.price * 100), c.description, c.syllabus.join("\n"), c.features.join("\n"), c.validity_days, c.id],
    ))!;
    existing.push(row);
    courseMap.set(c.id, row.id);
    if (target) toMerge.push([row.id, target.id]);
  }

  const need = <T>(m: Map<string, T>, k: string, what: string) => { const v = m.get(k); if (!v) throw new Error(`Unknown ${what} id "${k}"`); return v; };
  await db.tx(async (t) => {
    const users = new Map<string, string>();
    for (const s of data.students) {
      // Imported students set a password through "Forgot password".
      const u = (await t.one<{ id: string }>(
        `insert into users (full_name, email, mobile, college, password_hash, legacy_id) values ($1,$2,$3,$4,$5,$6)
         on conflict (email) do update set legacy_id = coalesce(users.legacy_id, excluded.legacy_id) returning id`,
        [s.name, s.email.toLowerCase(), s.mobile, s.college, `legacy$${randomToken()}`, s.id],
      ))!;
      users.set(s.id, u.id);
    }
    const orders = new Map<string, string>();
    for (const p of data.payments) {
      const courseId = need(courseMap, p.course_id, "course");
      const amt = Math.round(p.amount * 100);
      const o = (await t.one<{ id: string }>(
        `insert into orders (user_id, course_id, course_title, list_price_paise, amount_paise, status, gateway, gateway_order_id, gateway_payment_id, paid_at, verified_via)
         select $1, id, title, $3, $3, $4, 'legacy', $5, $6, $7, 'legacy' from courses where id = $2
         on conflict (gateway_order_id) do update set updated_at = now() returning id`,
        [need(users, p.student_id, "student"), courseId, amt, p.status, `legacy:${p.id}`, p.transaction_id ?? null, p.paid_at ?? null],
      ))!;
      orders.set(p.id, o.id);
    }
    for (const e of data.enrolments) {
      await t.query(
        `insert into enrolments (user_id, course_id, order_id, source, starts_at, expires_at) values ($1,$2,$3,'legacy',coalesce($4::timestamptz, now()),$5)
         on conflict (user_id, course_id) do nothing`,
        [need(users, e.student_id, "student"), need(courseMap, e.course_id, "course"), e.payment_id ? need(orders, e.payment_id, "payment") : null, e.starts_at ?? null, e.expires_at ?? null],
      );
    }
  });
  for (const [src, dst] of toMerge) await mergeCourses(null, src, dst);
  return { courses: data.courses.length, merged: toMerge.length, students: data.students.length, payments: data.payments.length, enrolments: data.enrolments.length };
}
