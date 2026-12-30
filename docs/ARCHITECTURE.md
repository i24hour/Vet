# Technical documentation

## Stack
Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL accessed with parameterised SQL through `pg`. Local development uses embedded PGlite, so no database server is needed.

## Layout
```
migrations/        SQL schema and seed data
scripts/           migrate, create-admin, import-legacy, backup, seed generator
src/lib/           domain logic (auth, access, payments, exams, learning, notify, storage, jobs)
src/actions/       validated mutations exposed at POST /api/v1/actions/<name>
src/app/(site)/    public website
src/app/dashboard, learn, exam, checkout   student experience
src/app/admin/     administration
src/app/api/       webhooks, files, cron, exports, mobile API
src/components/    shared UI
tests/             automated tests (Vitest)
```

## API
Every mutation is an action with a declared permission and a Zod schema. Browsers authenticate with the session cookie; native apps send `Authorization: Bearer <token>`.

| Endpoint | Purpose |
|---|---|
| `POST /api/v1/auth/token` | Exchange email and password for a bearer token |
| `GET /api/v1/courses`, `/api/v1/courses/:slug` | Public catalogue |
| `GET /api/v1/me`, `/me/courses`, `/me/tests`, `/me/live`, `/me/orders` | Student data |
| `GET /api/v1/lessons/:id` | Lesson content with a signed video source |
| `POST /api/v1/actions/:name` | Mutations, e.g. `checkout.start`, `lesson.progress`, `test.submit` |
| `POST /api/webhooks/razorpay` | Signed payment events |
| `GET /api/cron` | Scheduled jobs |

## Roles
| Role | Access |
|---|---|
| Super Admin | Everything, including refunds, settings, staff and logs |
| Admin | Courses, content, students, enquiries, payments (view), marketing, reports |
| Faculty | Content, tests and live classes for assigned courses |
| Student | Own account and enrolled content |

Permissions live in `src/lib/rbac.ts`.

## Payments
1. The server prices the order and creates a Razorpay order.
2. On return, the server checks the HMAC signature **and** fetches the payment from Razorpay, comparing order, amount and currency.
3. Signed webhooks and scheduled reconciliation cover cases where the browser closes early.
4. Marking the order paid and creating the enrolment happen in one transaction under a row lock.

## Security
- Passwords hashed with scrypt; session and reset tokens stored as SHA-256 hashes; at most five active sessions.
- HttpOnly, SameSite cookies and Fetch Metadata checks against CSRF.
- Rate limiting in PostgreSQL; honeypot and timing checks on public forms.
- Access to lessons, files, tests and live links is decided on the server. Files use short-lived signed URLs bound to the user.
- Uploads are restricted by type and size and checked against file signatures.
- User content is rendered as escaped text or a safe Markdown subset.
- Administrative changes are written to `audit_logs`.

## Extending the platform
| Feature | Where it fits |
|---|---|
| Android / iOS apps | `/api/v1` with bearer tokens |
| Referrals and affiliates | `users.referral_code`, `users.referred_by` |
| Bundles and subscriptions | `bundles`, `bundle_courses`; grant enrolments per course |
| Multilingual content | `translations`, `users.locale` |
| Faculty reports | `course_faculty` joined with progress and attempts |
| Recommendations, AI assistance, community | New modules in `src/lib` reading `lesson_progress` and `attempts` |
