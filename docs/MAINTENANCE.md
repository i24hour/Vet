# Backup and maintenance

## Backups

**Database.** Enable your provider's automated backups or point-in-time recovery, and keep an independent copy:

```bash
DATABASE_URL=postgres://... BACKUP_PASSPHRASE=... BACKUP_RCLONE_REMOTE=r2:topically-backups npm run backup
```

`scripts/backup.sh` writes a verified `pg_dump` archive, optionally encrypts it and copies it off-site, and deletes copies older than `RETENTION_DAYS` (default 30). Schedule it daily with cron, or set the GitHub variable `ENABLE_BACKUP=true` and secrets `BACKUP_DATABASE_URL` and `BACKUP_PASSPHRASE`. The Docker setup backs up nightly to `./backups`.

**Files and video.** Enable versioning or replication on the storage bucket and keep original lecture recordings offline.

## Restore

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -in backup.dump.enc -out backup.dump
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" backup.dump
```

Restore into a scratch database first to confirm the contents. Practise a restore every quarter.

## Routine

| When | Task |
|---|---|
| Daily | Review new enquiries, failed payments and refund requests |
| Weekly | Check **Admin → Logs** for errors and failed emails |
| Monthly | Update dependencies (`npm outdated`), run `npm test`, deploy through a preview |
| Quarterly | Test a restore, review staff accounts, rotate secrets if staff changed |
| Each exam cycle | Recheck syllabi against official notifications |

## Scheduled jobs

`/api/cron` sends live-class reminders and test announcements, submits expired exam attempts, reconciles open payments with Razorpay, retries queued email and clears stale sessions. Run it every 10–15 minutes.

## Monitoring

- Uptime: `GET /api/health` returns 200 when the database is reachable.
- Errors are stored in `error_logs`, printed as JSON to the host logs and posted to `ERROR_WEBHOOK_URL` if set.

## Troubleshooting

| Symptom | Check |
|---|---|
| Paid but not enrolled | Open the payment in admin and re-check with the gateway; verify the webhook secret |
| Emails not arriving | **Logs → Outbox**; confirm `EMAIL_FROM` domain is verified |
| Uploads fail | Bucket CORS rule and key permissions |
| Video unavailable | `BUNNY_*` variables and token authentication setting |
| Forgot owner password | `npm run admin:create` with the same email resets it |
