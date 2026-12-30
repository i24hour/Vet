import { db, type Db } from "./db";
import { env } from "./config";

export const DEFAULT_SETTINGS = {
  hero_title: "Your Journey Towards Veterinary Excellence Starts Here.",
  hero_subtitle: "Structured veterinary and animal science education, expert-guided learning and examination-oriented preparation—all in one place.",
  intro: "TOPICALLY Veterinary & Animal Science Academy is an online learning academy for veterinary and animal science students, graduates and competitive examination aspirants. Each course follows a clear syllabus, topic by topic, and brings lectures, study material, practice questions and mock examinations together in one place.",
  about: "",
  contact_email: "",
  contact_phone: "",
  whatsapp_number: "",
  address: "",
  support_hours: "",
  legal_name: "",
  gstin: "",
  grievance_officer: "",
  grievance_email: "",
  jurisdiction: "",
  notify_email: "",
  notify_whatsapp: "",
  instagram: "",
  youtube: "",
  facebook: "",
  telegram: "",
  linkedin: "",
  x: "",
  refund_window_days: "7",
  refund_policy_extra: "",
  require_verified_email: "true",
  certificates_enabled: "true",
};
export type Settings = typeof DEFAULT_SETTINGS;
export type SettingKey = keyof Settings;

export async function getSettings(q: Db = db): Promise<Settings> {
  const row = await q.one<{ value: Partial<Settings> }>("select value from settings where key = 'site'");
  return { ...DEFAULT_SETTINGS, ...(row?.value ?? {}) };
}

export async function saveSettings(patch: Partial<Settings>, q: Db = db) {
  await q.query(
    `insert into settings (key, value) values ('site', $1::jsonb)
     on conflict (key) do update set value = settings.value || excluded.value, updated_at = now()`,
    [JSON.stringify(patch)],
  );
}

export async function adminRecipients(q: Db = db): Promise<{ emails: string[]; whatsapp: string }> {
  const s = await getSettings(q);
  let emails = (s.notify_email || env("ADMIN_NOTIFY_EMAIL") || s.contact_email).split(",").map((e) => e.trim()).filter(Boolean);
  if (!emails.length) {
    emails = (await q.query<{ email: string }>("select email from users where role = 'super_admin' and status = 'active' limit 3")).map((r) => r.email);
  }
  return { emails, whatsapp: s.notify_whatsapp || env("ADMIN_NOTIFY_WHATSAPP") };
}

let cachedSecret: string | undefined;
/** Signing key for short-lived media links. Generated and stored in the database when APP_SECRET is unset. */
export async function appSecret(): Promise<string> {
  const fromEnv = env("APP_SECRET");
  if (fromEnv) return fromEnv;
  if (cachedSecret) return cachedSecret;
  await db.query(
    `insert into settings (key, value) values ('secret', to_jsonb(gen_random_uuid()::text || gen_random_uuid()::text)) on conflict (key) do nothing`,
  );
  const row = await db.one<{ value: string }>("select value from settings where key = 'secret'");
  cachedSecret = row!.value;
  return cachedSecret;
}
