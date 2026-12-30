import { db, type Db } from "./db";
import { hashPassword, randomToken, sha256, verifyPassword } from "./crypto";
import { integrations } from "./config";
import { AppError } from "./errors";
import { audit, rateLimit } from "./monitor";
import { notifyAdmins, notifyUser } from "./notify";
import { getSettings } from "./settings";
import type { Role } from "./rbac";

export interface User {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  role: Role;
  status: "active" | "suspended";
  college: string;
  qualification: string;
  interest: string;
  email_verified_at: Date | null;
  email_notifications: boolean;
  whatsapp_opt_in: boolean;
  marketing_opt_in: boolean;
  created_at: Date;
}
export interface SessionUser extends User { session_id: string }

export const USER_COLUMNS = "u.id, u.full_name, u.email, u.mobile, u.role, u.status, u.college, u.qualification, u.interest, u.email_verified_at, u.email_notifications, u.whatsapp_opt_in, u.marketing_opt_in, u.created_at";
export const SESSION_DAYS = 30;
const MAX_SESSIONS = 5;

export interface RegisterInput {
  full_name: string; email: string; mobile: string; password: string;
  college: string; interest: string; marketing_opt_in?: boolean; whatsapp_opt_in?: boolean;
}

async function issueToken(q: Db, userId: string, purpose: "verify_email" | "reset_password", hours: number) {
  const token = randomToken();
  await q.query("update auth_tokens set used_at = now() where user_id = $1 and purpose = $2 and used_at is null", [userId, purpose]);
  await q.query("insert into auth_tokens (user_id, purpose, token_hash, expires_at) values ($1,$2,$3, now() + make_interval(hours => $4))", [userId, purpose, sha256(token), hours]);
  return token;
}

export async function sendVerification(user: { id: string; full_name: string }, q: Db = db) {
  const token = await issueToken(q, user.id, "verify_email", 48);
  await notifyUser(user.id, {
    event: "verify_email", sensitive: true, subject: "Verify your email address",
    body: `Dear ${user.full_name},\n\nPlease confirm your email address to secure your TOPICALLY account. This link is valid for 48 hours.`,
    link: `/verify-email?token=${token}`, cta: "Verify email",
  }, q);
}

export async function register(input: RegisterInput): Promise<User> {
  const hash = await hashPassword(input.password);
  return db.tx(async (t) => {
    const user = await t.one<User>(
      `insert into users as u (full_name, email, mobile, password_hash, college, interest, consent_at, marketing_opt_in, whatsapp_opt_in)
       values ($1,$2,$3,$4,$5,$6, now(), $7, $8) on conflict (email) do nothing returning ${USER_COLUMNS}`,
      [input.full_name, input.email, input.mobile, hash, input.college, input.interest, !!input.marketing_opt_in, !!input.whatsapp_opt_in],
    );
    if (!user) throw new AppError("An account with this email already exists. Please log in instead.", 409, { email: "This email is already registered" });
    await notifyUser(user.id, {
      event: "registration", subject: "Welcome to TOPICALLY",
      body: `Dear ${user.full_name},\n\nYour student account has been created. You can explore courses, track your progress and manage your learning from your dashboard.`,
      link: "/dashboard", cta: "Go to dashboard",
    }, t);
    await sendVerification(user, t);
    await notifyAdmins({
      event: "admin_registration", subject: `New student registration: ${user.full_name}`,
      body: `${user.full_name} (${user.email}, ${user.mobile}) registered.\nInterest: ${user.interest || "Not specified"}`,
      link: `/admin/students/${user.id}`, cta: "View student",
    }, t);
    return user;
  });
}

export async function createSession(userId: string, meta: { ip?: string; userAgent?: string; kind?: "web" | "api" } = {}) {
  const token = randomToken();
  await db.query(
    "insert into sessions (user_id, token_hash, kind, ip, user_agent, expires_at) values ($1,$2,$3,$4,$5, now() + make_interval(days => $6))",
    [userId, sha256(token), meta.kind ?? "web", meta.ip ?? "", (meta.userAgent ?? "").slice(0, 300), SESSION_DAYS],
  );
  await db.query(
    `delete from sessions where user_id = $1 and (expires_at < now() or id in
      (select id from sessions where user_id = $1 order by created_at desc offset $2))`,
    [userId, MAX_SESSIONS],
  );
  return token;
}

export async function login(email: string, password: string, ip: string): Promise<User> {
  await rateLimit(`login:ip:${ip}`, 30, 900);
  await rateLimit(`login:email:${email}`, 8, 900);
  const row = await db.one<User & { password_hash: string }>(`select ${USER_COLUMNS}, u.password_hash from users u where u.email = $1`, [email]);
  const ok = await verifyPassword(password, row?.password_hash ?? "");
  if (!row || !ok) throw new AppError("Incorrect email or password.", 401);
  if (row.status !== "active") throw new AppError("This account has been suspended. Please contact support.", 403);
  await db.query("delete from rate_limits where key = $1", [`login:email:${email}`]);
  const { password_hash: _, ...user } = row;
  if (user.role !== "student") await audit(user, "auth.login", "user", user.id, {}, ip);
  return user;
}

export async function userFromToken(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token || token.length > 200) return null;
  const row = await db.one<SessionUser & { stale: boolean }>(
    `select ${USER_COLUMNS}, s.id as session_id, s.last_seen_at < now() - interval '10 minutes' as stale
     from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and u.status = 'active'`,
    [sha256(token)],
  );
  if (!row) return null;
  const { stale, ...user } = row;
  if (stale) await db.query("update sessions set last_seen_at = now() where id = $1", [user.session_id]);
  return user;
}

export const destroySession = (token: string) => db.query("delete from sessions where token_hash = $1", [sha256(token)]);

async function consumeToken(t: Db, token: string, purpose: string) {
  const row = await t.one<{ user_id: string }>(
    "update auth_tokens set used_at = now() where token_hash = $1 and purpose = $2 and used_at is null and expires_at > now() returning user_id",
    [sha256(token), purpose],
  );
  if (!row) throw new AppError("This link is invalid or has expired. Please request a new one.");
  return row.user_id;
}

export async function verifyEmail(token: string) {
  await db.tx(async (t) => {
    const userId = await consumeToken(t, token, "verify_email");
    await t.query("update users set email_verified_at = coalesce(email_verified_at, now()), updated_at = now() where id = $1", [userId]);
  });
}

export async function requestPasswordReset(email: string, ip: string) {
  await rateLimit(`reset:ip:${ip}`, 10, 3600);
  await rateLimit(`reset:email:${email}`, 3, 3600);
  const user = await db.one<User>(`select ${USER_COLUMNS} from users u where email = $1 and status = 'active'`, [email]);
  if (!user) return;
  await sendPasswordReset(user);
}

export async function sendPasswordReset(user: { id: string; full_name: string }, hours = 1, q: Db = db) {
  const token = await issueToken(q, user.id, "reset_password", hours);
  await notifyUser(user.id, {
    event: "password_reset", sensitive: true, subject: "Reset your password",
    body: `Dear ${user.full_name},\n\nUse the button below to choose a new password. The link is valid for ${hours} hour${hours > 1 ? "s" : ""}. If you did not ask for this, you can ignore this email.`,
    link: `/reset-password?token=${token}`, cta: "Choose a new password",
  }, q);
}

export async function resetPassword(token: string, password: string) {
  const hash = await hashPassword(password);
  await db.tx(async (t) => {
    const userId = await consumeToken(t, token, "reset_password");
    // Reaching the emailed link also proves control of the mailbox.
    await t.query("update users set password_hash = $2, email_verified_at = coalesce(email_verified_at, now()), updated_at = now() where id = $1", [userId, hash]);
    await t.query("delete from sessions where user_id = $1", [userId]);
  });
}

export async function changePassword(user: SessionUser, current: string, next: string) {
  await rateLimit(`pw:${user.id}`, 8, 900);
  const row = await db.one<{ password_hash: string }>("select password_hash from users where id = $1", [user.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) throw new AppError("Your current password is incorrect.", 400, { current: "Incorrect password" });
  await db.query("update users set password_hash = $2, updated_at = now() where id = $1", [user.id, await hashPassword(next)]);
  await db.query("delete from sessions where user_id = $1 and id <> $2", [user.id, user.session_id]);
}

/** Verification is enforced only when the platform can actually deliver the email. */
export async function mustVerifyEmail(user: User) {
  if (user.email_verified_at || !integrations.email()) return false;
  return (await getSettings()).require_verified_email === "true";
}
