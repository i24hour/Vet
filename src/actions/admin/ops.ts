import { randomBytes } from "node:crypto";
import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/crypto";
import { sendPasswordReset } from "@/lib/auth";
import { AppError, notFoundError } from "@/lib/errors";
import { runJobs } from "@/lib/jobs";
import { audit } from "@/lib/monitor";
import { flushOutbox } from "@/lib/notify";
import { DEFAULT_SETTINGS, saveSettings, type SettingKey } from "@/lib/settings";
import { email, id, mobile, text } from "@/lib/validate";

const settingKeys = Object.keys(DEFAULT_SETTINGS) as SettingKey[];

export const opsActions: Record<string, Action> = {
  "admin.settings.save": action("settings", z.record(z.string(), z.union([z.string(), z.boolean()])), async (i, { user, ip }) => {
    const patch: Record<string, string> = {};
    for (const key of settingKeys) {
      if (!(key in i)) continue;
      const v = i[key];
      if (key === "require_verified_email" || key === "certificates_enabled") patch[key] = v === true || v === "true" || v === "on" ? "true" : "false";
      else patch[key] = String(v ?? "").trim().slice(0, key === "intro" || key === "about" || key === "refund_policy_extra" ? 20000 : 500);
    }
    await saveSettings(patch);
    await audit(user, "settings.update", "settings", "site", { keys: Object.keys(patch) }, ip);
    return { message: "Settings saved." };
  }),

  "admin.staff.create": action("staff", z.object({
    full_name: text(120, 2, "Full name"), email, mobile: z.union([z.literal(""), mobile]).optional().default(""),
    role: z.enum(["super_admin", "admin", "faculty"]),
  }), async (i, { user, ip }) => {
    const password = `T${randomBytes(8).toString("base64url")}9a`;
    const hash = await hashPassword(password);
    const row = await db.one<{ id: string; full_name: string }>(
      `insert into users (full_name, email, mobile, password_hash, role, email_verified_at, consent_at)
       values ($1,$2,$3,$4,$5, now(), now()) on conflict (email) do nothing returning id, full_name`,
      [i.full_name, i.email, i.mobile, hash, i.role],
    );
    if (!row) throw new AppError("An account with this email already exists.", 409, { email: "This email is already registered" });
    await sendPasswordReset(row, 48);
    await audit(user, "staff.create", "user", row.id, { role: i.role, email: i.email }, ip);
    return { message: "Staff account created. A password reset email has been queued." };
  }),
  "admin.staff.role": action("staff", z.object({ id, role: z.enum(["super_admin", "admin", "faculty", "student"]) }), async (i, { user, ip }) => {
    if (i.id === user.id && i.role !== "super_admin") throw new AppError("You cannot demote your own account.");
    const target = await db.one<{ id: string; role: string }>("select id, role from users where id = $1", [i.id]);
    if (!target) throw notFoundError("Account not found.");
    if (target.role === "super_admin" && i.role !== "super_admin") {
      const n = (await db.one<{ n: number }>("select count(*)::int as n from users where role = 'super_admin' and status = 'active'"))!.n;
      if (n <= 1) throw new AppError("The last Super Admin cannot be demoted.");
    }
    await db.query("update users set role = $2, updated_at = now() where id = $1", [i.id, i.role]);
    if (i.role === "student") await db.query("delete from course_faculty where user_id = $1", [i.id]);
    await audit(user, "staff.role", "user", i.id, { from: target.role, to: i.role }, ip);
    return { message: "Role updated." };
  }),
  "admin.staff.suspend": action("staff", z.object({ id }), async (i, { user, ip }) => {
    if (i.id === user.id) throw new AppError("You cannot suspend your own account.");
    const target = await db.one<{ role: string }>("select role from users where id = $1", [i.id]);
    if (!target) throw notFoundError("Account not found.");
    if (target.role === "student") throw new AppError("Suspend students from the student directory.");
    if (target.role === "super_admin") {
      const n = (await db.one<{ n: number }>("select count(*)::int as n from users where role = 'super_admin' and status = 'active'"))!.n;
      if (n <= 1) throw new AppError("The last Super Admin cannot be suspended.");
    }
    await db.query("update users set status = 'suspended', updated_at = now() where id = $1", [i.id]);
    await db.query("delete from sessions where user_id = $1", [i.id]);
    await audit(user, "staff.suspend", "user", i.id, {}, ip);
    return { message: "Staff account suspended." };
  }),
  "admin.staff.reactivate": action("staff", z.object({ id }), async (i, { user, ip }) => {
    const target = await db.one<{ role: string }>("select role from users where id = $1", [i.id]);
    if (!target) throw notFoundError("Account not found.");
    if (target.role === "student") throw new AppError("Reactivate students from the student directory.");
    await db.query("update users set status = 'active', updated_at = now() where id = $1", [i.id]);
    await audit(user, "staff.reactivate", "user", i.id, {}, ip);
    return { message: "Staff account reactivated." };
  }),

  "admin.outbox.retry": action("audit", z.object({ id }), async (i, { user, ip }) => {
    const row = await db.one<{ id: string; sensitive: boolean; status: string }>("select id, sensitive, status from outbox where id = $1", [i.id]);
    if (!row) throw notFoundError("Message not found.");
    if (row.sensitive) throw new AppError("Sensitive messages cannot be retried from the log.");
    if (row.status !== "failed") throw new AppError("Only failed messages can be retried.");
    await db.query("update outbox set status = 'queued', next_attempt_at = now(), last_error = '' where id = $1", [i.id]);
    await flushOutbox(10);
    await audit(user, "outbox.retry", "outbox", i.id, {}, ip);
    return { message: "Retry queued." };
  }),
  "admin.jobs.run": action("audit", z.object({}), async (_, { user, ip }) => {
    const result = await runJobs();
    await audit(user, "jobs.run", "jobs", "scheduled", result, ip);
    return { message: `Jobs finished. Reminders: ${result.reminders}, tests: ${result.tests}, reconciled: ${result.reconciled}, emails sent: ${result.sent}.` };
  }),
};
