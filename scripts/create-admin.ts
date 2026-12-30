// Usage: ADMIN_PASSWORD=... npm run admin:create -- owner@example.com "Full Name"
import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/crypto";
import { password as passwordRule } from "../src/lib/validate";

const [emailArg, ...nameParts] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const pw = process.env.ADMIN_PASSWORD ?? "";
if (!email || !pw) {
  console.error('Usage: ADMIN_PASSWORD="<password>" npm run admin:create -- <email> "<full name>"');
  process.exit(1);
}
const check = passwordRule.safeParse(pw);
if (!check.success) { console.error(check.error.issues[0].message); process.exit(1); }
await db.query(
  `insert into users (full_name, email, password_hash, role, email_verified_at, consent_at) values ($1,$2,$3,'super_admin',now(),now())
   on conflict (email) do update set role = 'super_admin', status = 'active', password_hash = excluded.password_hash, email_verified_at = coalesce(users.email_verified_at, now())`,
  [nameParts.join(" ") || "Administrator", email, await hashPassword(pw)],
);
console.log(`Super Admin ready: ${email}`);
await db.close();
