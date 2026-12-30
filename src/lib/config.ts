export const BRAND = "TOPICALLY Veterinary & Animal Science Academy";
export const BRAND_SHORT = "TOPICALLY";
export const TAGLINE = "Learn. Practise. Prepare. Excel.";

export const env = (name: string) => process.env[name]?.trim() ?? "";

/** Public origin used in emails, canonical URLs and the sitemap. */
export function siteUrl(): string {
  const explicit = env("APP_URL") || env("SITE_URL");
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = env("VERCEL_PROJECT_PRODUCTION_URL");
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const isProduction = () => process.env.NODE_ENV === "production";

/** Local development only: lets verification and reset links be read without an email provider. */
export const devMailbox = () =>
  !isProduction() && !env("CURSOR_APP_ID") && !env("DATABASE_URL") && env("DEV_MAILBOX") !== "0";

export const integrations = {
  razorpay: () => Boolean(env("RAZORPAY_KEY_ID") && env("RAZORPAY_KEY_SECRET")),
  razorpayWebhook: () => Boolean(env("RAZORPAY_WEBHOOK_SECRET")),
  email: () => Boolean(env("EMAIL_FROM") && (env("RESEND_API_KEY") || env("SMTP_HOST"))),
  whatsapp: () => Boolean(env("WHATSAPP_TOKEN") && env("WHATSAPP_PHONE_NUMBER_ID")),
  s3: () => Boolean(env("S3_BUCKET") && env("S3_ACCESS_KEY_ID") && env("S3_SECRET_ACCESS_KEY")),
  bunny: () => Boolean(env("BUNNY_LIBRARY_ID") && env("BUNNY_TOKEN_KEY")),
  cron: () => Boolean(env("CRON_SECRET")),
};

export const INTEGRATION_LABELS: Record<keyof typeof integrations, string> = {
  razorpay: "Razorpay payments", razorpayWebhook: "Razorpay webhook", email: "Email delivery", whatsapp: "WhatsApp (optional)",
  s3: "File storage (optional)", bunny: "Video hosting (optional)", cron: "Scheduled jobs",
};
