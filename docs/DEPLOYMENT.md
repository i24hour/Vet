# Deployment and domain setup

The platform is a standard Next.js application backed by PostgreSQL. Keep every account below registered to the academy owner's own email address.

## 1. Accounts to create

| Service | Recommended | Purpose |
|---|---|---|
| Source code | GitHub (private repository) | Owns the codebase |
| Hosting | Vercel Pro, or a VPS with Docker | Runs the website |
| Database | Neon, Supabase, or self-hosted PostgreSQL 15+ | All records |
| Payments | Razorpay | UPI, cards, net banking |
| Email | Resend or any SMTP provider | Transactional email |
| File storage | Cloudflare R2 (or AWS S3) | PDFs, images, presentations |
| Video | Bunny Stream | Adaptive, access-controlled lectures |
| WhatsApp (optional) | Meta WhatsApp Business Cloud API | Template notifications |

## 2. Estimated recurring costs

Approximate list prices. Confirm current pricing with each provider before committing.

| Item | Small launch (up to ~500 students) | Growing (~5,000 students) |
|---|---|---|
| Domain (.in / .com) | ₹800–1,500 per year | same |
| Hosting | Vercel Pro ~US$20/month, or VPS ~₹800–1,500/month | US$20–60/month |
| Database | Free tier to ~US$25/month | US$25–70/month |
| Video (Bunny Stream) | ~US$0.01/GB stored + ~US$0.01–0.06/GB delivered; typically US$5–30/month for 100 hours of lectures | US$50–250/month depending on viewing |
| File storage (R2) | Free up to 10 GB, then ~US$0.015/GB; no egress fees | Under US$5/month |
| Email (Resend) | Free up to 3,000/month | ~US$20/month |
| Razorpay | ~2% per transaction + GST, no fixed fee | same |
| WhatsApp | Per-message charge set by Meta | same |

Vercel's free Hobby plan does not permit commercial use.

## 3. Configure services

Copy `.env.example` to `.env` and fill it in. Generate secrets with `openssl rand -hex 32`.

### Razorpay
1. Complete KYC. Razorpay checks for live Contact, Terms, Privacy and Refund pages, so fill in **Admin → Settings** first.
2. Create API keys and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Under **Settings → Webhooks**, add `https://YOUR-DOMAIN/api/webhooks/razorpay` with a strong secret (`RAZORPAY_WEBHOOK_SECRET`) and enable: `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`.
4. Test end to end with test-mode keys, then switch to live keys.

### Email
Verify your sending domain (SPF, DKIM, DMARC) with the provider. Set `EMAIL_FROM` and either `RESEND_API_KEY` or the `SMTP_*` values.

### File storage
Create a **private** bucket and an access key limited to it. Set the `S3_*` variables (for R2, `S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com`). Add this CORS rule so admins can upload from the browser:

```json
[{ "AllowedOrigins": ["https://YOUR-DOMAIN"], "AllowedMethods": ["PUT", "GET", "HEAD"], "AllowedHeaders": ["*"], "MaxAgeSeconds": 3600 }]
```

Without a bucket, uploads are stored in PostgreSQL (default limit 50 MB per file). That suits a small start but is not recommended for video.

### Video (Bunny Stream)
Create a Stream library, enable **Embed view token authentication**, and copy the library ID and token authentication key into `BUNNY_LIBRARY_ID` and `BUNNY_TOKEN_KEY`. Restrict allowed domains to your site. Admins then paste each video's ID into a lesson.

### WhatsApp
Create a utility template with two body variables, for example `Update from TOPICALLY: {{1}}. {{2}}`, and map it in `WHATSAPP_TEMPLATES`. Messages go only to students who opted in.

## 4a. Deploy on Vercel
1. Import the repository. Add all environment variables, including `APP_URL=https://YOUR-DOMAIN`.
2. Deploy. `npm run build` applies database migrations automatically.
3. Schedule `/api/cron` every 10–15 minutes with header `Authorization: Bearer <CRON_SECRET>`. Either set the GitHub variable `APP_URL` and secret `CRON_SECRET` to use `.github/workflows/ops.yml`, or add a Vercel cron. Without `CRON_SECRET`, jobs run at most every 10 minutes when someone uses the site.

If `DATABASE_URL` points to a temporary database, set `DATABASE_EXPIRES_AT` to its deletion time. After that time, whenever the database cannot be reached, the site shows the starter catalogue in read-only mode and pauses sign-in, registration and enquiries. Remove `DATABASE_EXPIRES_AT` once the database is permanent.

## 4b. Deploy on a VPS with Docker
1. Install Docker, clone the repository and create `.env` with `DOMAIN`, `APP_URL=https://DOMAIN`, `POSTGRES_PASSWORD` and `CRON_SECRET`.
2. Point the domain's A record to the server and run `docker compose up -d --build`.
3. Caddy issues HTTPS certificates. Scheduled jobs and nightly backups start automatically. Copy `./backups` off the server.

## 5. Domain
Add the domain in your host's dashboard and create the DNS records it shows (typically an `A` record for the root and a `CNAME` for `www`). Redirect one to the other and set `APP_URL` to the final address.

## 6. First administrator
Set `ADMIN_SETUP_TOKEN`, open `https://YOUR-DOMAIN/setup` and create the owner account. The page disables itself afterwards; remove the token anyway. Alternatively run:

```bash
ADMIN_PASSWORD='choose-a-strong-one-1' npm run admin:create -- owner@example.com "Owner Name"
```

## 7. Launch checklist
- Fill in contact details, legal name, grievance officer and refund window in **Settings**.
- Have the Privacy, Terms and Refund pages reviewed for your business.
- Review each course's price, validity and language, then confirm the price to open enrolment.
- Verify the ICAR and UPSC syllabi against the current official notifications.
- Review the starter lessons, questions and articles, and upload lectures.
- Complete one live low-value purchase and refund.
- Add the site to Google Search Console (`GOOGLE_SITE_VERIFICATION`) and submit `/sitemap.xml`.
- Point an uptime monitor at `/api/health` and set `ERROR_WEBHOOK_URL`.
