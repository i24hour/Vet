import { z } from "zod";
import { action, publicAction, type Action } from "./define";
import { db } from "@/lib/db";
import * as auth from "@/lib/auth";
import { env } from "@/lib/config";
import { hashPassword, safeEqual } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import { safePath } from "@/lib/format";
import { audit, rateLimit } from "@/lib/monitor";
import { isStaff } from "@/lib/rbac";
import { enquirySchema, submitEnquiry } from "@/lib/enquiries";
import { bool, email, id, mobile, optional, password, text } from "@/lib/validate";

const home = (u: auth.User, next?: string) => safePath(next, isStaff(u.role) ? "/admin" : "/dashboard");
const match = <T extends { password: string; confirm: string }>(v: T) => v.password === v.confirm;
const mismatch = { path: ["confirm"], message: "Passwords do not match" };

export const accountActions: Record<string, Action> = {
  "auth.register": publicAction(
    z.object({
      full_name: text(120, 2, "Full name"), email, mobile, password, confirm: z.string(), college: optional(160),
      interest: text(160, 1, "Course or examination interest"), consent: bool.refine(Boolean, "Please accept the terms to continue"),
      marketing_opt_in: bool, whatsapp_opt_in: bool, next: optional(500), website: optional(),
    }).refine(match, mismatch),
    async (i, ctx) => {
      if (i.website) throw new AppError("Registration failed.");
      await rateLimit(`register:${ctx.ip}`, 10, 3600);
      const user = await auth.register(i);
      ctx.setSession(await auth.createSession(user.id, ctx));
      return { redirect: home(user, i.next) };
    },
  ),
  "auth.login": publicAction(z.object({ email, password: z.string().min(1, "Password is required").max(128), next: optional(500) }), async (i, ctx) => {
    const user = await auth.login(i.email, i.password, ctx.ip);
    ctx.setSession(await auth.createSession(user.id, ctx));
    return { redirect: home(user, i.next) };
  }),
  "auth.setup": publicAction(z.object({ token: text(500, 1, "Setup token"), full_name: text(120, 2, "Full name"), email, password, confirm: z.string() }).refine(match, mismatch), async (i, ctx) => {
    await rateLimit(`setup:${ctx.ip}`, 10, 3600);
    const expected = env("ADMIN_SETUP_TOKEN");
    if (expected.length < 16 || !safeEqual(expected, i.token)) throw new AppError("Invalid setup token.", 403);
    const hash = await hashPassword(i.password);
    const id = await db.tx(async (t) => {
      await t.query("select pg_advisory_xact_lock(7272742)");
      if (await t.one("select 1 from users where role = 'super_admin'")) throw new AppError("Setup has already been completed.", 409);
      const u = (await t.one<{ id: string }>("insert into users (full_name, email, password_hash, role, email_verified_at, consent_at) values ($1,$2,$3,'super_admin',now(),now()) returning id", [i.full_name, i.email, hash]))!;
      await audit({ id: u.id, email: i.email }, "staff.setup", "user", u.id, {}, ctx.ip, t);
      return u.id;
    });
    ctx.setSession(await auth.createSession(id, ctx));
    return { redirect: "/admin" };
  }),
  "auth.logout": publicAction(z.object({}), async (_, ctx) => {
    if (ctx.token) await auth.destroySession(ctx.token);
    ctx.setSession(null);
    return { redirect: "/" };
  }),
  "auth.forgot": publicAction(z.object({ email }), async (i, ctx) => {
    await auth.requestPasswordReset(i.email, ctx.ip);
    return { message: "If an account exists for that email, a reset link is on its way." };
  }),
  "auth.reset": publicAction(z.object({ token: text(200), password, confirm: z.string() }).refine(match, mismatch), async (i, ctx) => {
    await rateLimit(`reset-do:${ctx.ip}`, 20, 3600);
    await auth.resetPassword(i.token, i.password);
    ctx.setSession(null);
    return { redirect: "/login?reset=1" };
  }),
  "auth.verify": publicAction(z.object({ token: text(200) }), async (i, ctx) => {
    await rateLimit(`verify:${ctx.ip}`, 20, 3600);
    await auth.verifyEmail(i.token);
    return { redirect: ctx.user ? "/dashboard?verified=1" : "/login?verified=1" };
  }),
  "auth.resend": action("user", z.object({}), async (_, { user }) => {
    if (user.email_verified_at) return { message: "Your email is already verified." };
    await rateLimit(`resend:${user.id}`, 3, 3600);
    await auth.sendVerification(user);
    return { message: "Verification email sent." };
  }),
  "account.update": action("user", z.object({
    full_name: text(120, 2, "Full name"), mobile: z.union([z.literal(""), mobile]), college: optional(160), qualification: optional(100), interest: optional(160),
    email_notifications: bool, whatsapp_opt_in: bool, marketing_opt_in: bool,
  }), async (i, { user }) => {
    if (!i.mobile && !isStaff(user.role)) throw new AppError("Mobile number is required", 400, { mobile: "Mobile number is required" });
    await db.query(
      `update users set full_name=$2, mobile=$3, college=$4, qualification=$5, interest=$6, email_notifications=$7, whatsapp_opt_in=$8, marketing_opt_in=$9, updated_at=now() where id=$1`,
      [user.id, i.full_name, i.mobile, i.college, i.qualification, i.interest, i.email_notifications, i.whatsapp_opt_in, i.marketing_opt_in],
    );
    return { message: "Profile saved." };
  }),
  "account.password": action("user", z.object({ current: z.string().min(1, "Enter your current password").max(128), password, confirm: z.string() }).refine(match, mismatch), async (i, { user }) => {
    await auth.changePassword(user, i.current, i.password);
    return { message: "Password changed. Other devices have been signed out." };
  }),
  "account.revokeSession": action("user", z.object({ id }), async (i, { user }) => {
    await db.query("delete from sessions where id = $1 and user_id = $2 and id <> $3", [i.id, user.id, user.session_id]);
    return { message: "Session signed out." };
  }),
  "account.delete": action("user", z.object({ password: z.string().min(1).max(128) }), async (i, ctx) => {
    const { user } = ctx;
    if (user.role !== "student") throw new AppError("Staff accounts must be removed by a Super Admin.");
    await auth.login(user.email, i.password, ctx.ip);
    // Personal data is erased; payment records are retained for tax and accounting law.
    await db.tx(async (t) => {
      await t.query("delete from sessions where user_id = $1", [user.id]);
      await t.query("delete from auth_tokens where user_id = $1", [user.id]);
      await t.query("delete from notifications where user_id = $1", [user.id]);
      await t.query("delete from lesson_progress where user_id = $1", [user.id]);
      await t.query("delete from attempts where user_id = $1", [user.id]);
      await t.query("delete from outbox where recipient = $1", [user.email]);
      await t.query("update enquiries set name='Deleted user', mobile='', email='', college='', qualification='', message='[removed]' where user_id = $1", [user.id]);
      await t.query("update enrolments set status='revoked', certificate_no=null, updated_at=now() where user_id = $1", [user.id]);
      await t.query(
        `update users set full_name='Deleted user', email=$2, mobile='', college='', qualification='', interest='', password_hash='deleted', status='suspended',
           email_notifications=false, whatsapp_opt_in=false, marketing_opt_in=false, updated_at=now() where id=$1`,
        [user.id, `deleted-${user.id}@invalid.local`],
      );
      await audit({ id: user.id, email: "deleted" }, "account.erase", "user", user.id, {}, "", t);
    });
    ctx.setSession(null);
    return { redirect: "/" };
  }),
  "notifications.read": action("user", z.object({}), async (_, { user }) => {
    await db.query("update notifications set read_at = now() where user_id = $1 and read_at is null", [user.id]);
    return { message: "All notifications marked as read." };
  }),
  "enquiry.submit": publicAction(enquirySchema, async (i, ctx) => {
    const r = await submitEnquiry(i, ctx.user, ctx.ip);
    return { ref: r.ref_no, message: `Thank you. Your enquiry has been received. Reference: ${r.ref_no}.` };
  }),
};
