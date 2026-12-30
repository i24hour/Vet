# Database

PostgreSQL 15 or later. The authoritative schema is `migrations/001_schema.sql`; `002_seed.sql` loads the initial catalogue. Money is stored in paise. All timestamps are `timestamptz`.

## Tables

| Area | Tables |
|---|---|
| Accounts | `users`, `sessions`, `auth_tokens`, `rate_limits` |
| Catalogue and LMS | `courses`, `course_faculty`, `modules`, `chapters`, `lessons`, `resources`, `files`, `file_chunks` |
| Commerce | `orders`, `payment_events`, `coupons`, `enrolments` |
| Learning | `lesson_progress`, `tests`, `questions`, `attempts`, `live_classes` |
| Communication | `enquiries`, `enquiry_notes`, `announcements`, `notifications`, `outbox` |
| Website content | `settings`, `faqs`, `banners`, `testimonials`, `articles` |
| Operations | `audit_logs`, `error_logs`, `schema_migrations` |
| Reserved for expansion | `bundles`, `bundle_courses`, `translations` |

## Key relationships and rules

- `courses → modules → chapters → lessons`. Deleting a parent cascades to its content.
- `orders` and `enrolments` use `on delete restrict`, so a course or user with financial history cannot be deleted. Archive the course or anonymise the user instead.
- One enrolment per `(user_id, course_id)`. Access is active when `status = 'active'` and `expires_at` is null or in the future. A null `validity_days` means lifetime access.
- `orders.gateway_order_id`, `orders.gateway_payment_id` and `payment_events.event_key` are unique, which makes payment processing idempotent.
- `attempts.paper` stores a snapshot of the questions served, so editing a test never alters past results. A partial unique index allows one open attempt per student and test.
- `outbox` holds every email and WhatsApp message. Links in sensitive messages (verification, reset) are erased after delivery.
- A test with `course_id = null` is open to every registered student.

## Migrations

Add a new file such as `migrations/020_add_feature.sql`. Never edit an applied migration, and prefer additive changes. `npm run migrate` (also run by `npm run build`) applies pending files in order inside transactions.

## Importing data from a previous system

Export the old data to JSON and run `npm run import:legacy -- export.json`. Amounts are in rupees.

```json
{
  "courses": [
    { "id": 4, "title": "Livestock Production & Management", "price": 599, "syllabus": ["Topic A"], "features": [], "validity_days": 180 },
    { "id": 9, "title": "LPM", "price": 599 }
  ],
  "students": [{ "id": 1, "name": "Student Name", "email": "student@example.com", "mobile": "9876543210" }],
  "payments": [{ "id": 10, "student_id": 1, "course_id": 4, "amount": 599, "status": "successful", "transaction_id": "pay_x", "paid_at": "2026-06-01" }],
  "enrolments": [{ "student_id": 1, "course_id": 4, "payment_id": 10, "starts_at": "2026-06-01", "expires_at": null }]
}
```

Courses matching an existing title, including duplicate Livestock Production and Management records, are merged into it. Syllabus and features are combined, and enrolments, payments and content move to the surviving course. The duplicate is archived and its old URL redirects. Imported students sign in through **Forgot password**. The import can be re-run safely. The same merge is available in the admin course editor.
