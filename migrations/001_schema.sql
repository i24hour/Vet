-- TOPICALLY Veterinary & Animal Science Academy: core schema.
-- Money is stored in paise (integer). Timestamps are timestamptz.

create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique check (email = lower(email)),
  mobile text not null default '',
  password_hash text not null,
  role text not null default 'student' check (role in ('super_admin', 'admin', 'faculty', 'student')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  college text not null default '',
  qualification text not null default '',
  interest text not null default '',
  locale text not null default 'en',
  email_verified_at timestamptz,
  consent_at timestamptz,
  marketing_opt_in boolean not null default false,
  whatsapp_opt_in boolean not null default false,
  email_notifications boolean not null default true,
  referred_by uuid references users(id) on delete set null,
  referral_code text unique,
  legacy_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index users_role_idx on users (role, created_at desc);
create index users_mobile_idx on users (mobile);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  kind text not null default 'web' check (kind in ('web', 'api')),
  user_agent text not null default '',
  ip text not null default '',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user_idx on sessions (user_id);

create table auth_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  purpose text not null check (purpose in ('verify_email', 'reset_password')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index auth_tokens_user_idx on auth_tokens (user_id, purpose);

create table rate_limits (
  key text primary key,
  count integer not null,
  window_start timestamptz not null
);

-- Uploaded files. Bytes live in object storage (s3) or in file_chunks (db).
create table files (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mime text not null,
  size bigint not null,
  storage text not null check (storage in ('s3', 'db')),
  storage_key text not null,
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  status text not null default 'uploading' check (status in ('uploading', 'ready')),
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table file_chunks (
  file_id uuid not null references files(id) on delete cascade,
  idx integer not null,
  data bytea not null,
  primary key (file_id, idx)
);

create table courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_description text not null default '',
  description text not null default '',
  category text not null default 'Subject Course',
  subject text not null default '',
  exam text not null default '',
  language text not null default 'English',
  audience text not null default '',
  thumbnail_url text not null default '/images/fallback.webp',
  thumbnail_alt text not null default '',
  price_paise integer not null default 0 check (price_paise >= 0),
  price_confirmed boolean not null default false,
  syllabus_verified boolean not null default false,
  validity_days integer check (validity_days is null or validity_days > 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  sort_order integer not null default 100,
  objectives text not null default '',
  outcomes text not null default '',
  syllabus text not null default '',
  syllabus_note text not null default '',
  features text not null default '',
  lectures_info text not null default '',
  materials_info text not null default '',
  tests_info text not null default '',
  live_info text not null default '',
  certificate_enabled boolean not null default false,
  meta_title text not null default '',
  meta_description text not null default '',
  merged_into uuid references courses(id),
  legacy_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index courses_status_idx on courses (status, sort_order);

create table course_faculty (
  course_id uuid not null references courses(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  primary key (course_id, user_id)
);

create table modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  position integer not null default 0
);
create index modules_course_idx on modules (course_id, position);

create table chapters (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references modules(id) on delete cascade,
  title text not null,
  position integer not null default 0
);
create index chapters_module_idx on chapters (module_id, position);

create table lessons (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters(id) on delete cascade,
  title text not null,
  summary text not null default '',
  body text not null default '',
  video_provider text not null default 'none' check (video_provider in ('none', 'bunny', 'file')),
  video_ref text not null default '',
  video_low_ref text not null default '',
  duration_minutes integer not null default 0,
  practice text not null default '',
  is_preview boolean not null default false,
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index lessons_chapter_idx on lessons (chapter_id, position);

create table resources (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  lesson_id uuid references lessons(id) on delete cascade,
  title text not null,
  kind text not null default 'pdf' check (kind in ('pdf', 'presentation', 'image', 'reading', 'other')),
  file_id uuid references files(id) on delete restrict,
  url text not null default '',
  downloadable boolean not null default true,
  created_at timestamptz not null default now(),
  check (file_id is not null or url <> '')
);
create index resources_course_idx on resources (course_id);
create index resources_lesson_idx on resources (lesson_id);
create index resources_file_idx on resources (file_id);

create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  description text not null default '',
  kind text not null check (kind in ('percent', 'flat')),
  value integer not null check (value > 0),
  course_id uuid references courses(id) on delete cascade,
  max_uses integer,
  used_count integer not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create sequence receipt_seq start 1001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete restrict,
  course_id uuid not null references courses(id) on delete restrict,
  course_title text not null,
  validity_days integer,
  list_price_paise integer not null,
  discount_paise integer not null default 0,
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  coupon_id uuid references coupons(id) on delete set null,
  coupon_code text not null default '',
  status text not null default 'pending' check (status in ('pending', 'successful', 'failed', 'cancelled', 'refunded')),
  gateway text not null default 'razorpay',
  gateway_order_id text unique,
  gateway_payment_id text unique,
  method text not null default '',
  failure_reason text not null default '',
  verified_via text not null default '',
  receipt_no text unique,
  refund_id text not null default '',
  refund_status text not null default 'none' check (refund_status in ('none', 'requested', 'processing', 'processed', 'rejected')),
  refund_reason text not null default '',
  refund_requested_at timestamptz,
  refunded_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on orders (user_id, created_at desc);
create index orders_status_idx on orders (status, created_at desc);
create index orders_course_idx on orders (course_id);

create table payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete restrict,
  event_key text not null unique,
  event_type text not null,
  source text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index payment_events_order_idx on payment_events (order_id, created_at);

create table enrolments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete restrict,
  course_id uuid not null references courses(id) on delete restrict,
  order_id uuid references orders(id) on delete restrict,
  source text not null check (source in ('payment', 'manual', 'free', 'legacy')),
  status text not null default 'active' check (status in ('active', 'revoked')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  granted_by uuid references users(id) on delete set null,
  note text not null default '',
  completed_at timestamptz,
  certificate_no text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index enrolments_course_idx on enrolments (course_id, status);

create table lesson_progress (
  user_id uuid not null references users(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  position_seconds integer not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_recent_idx on lesson_progress (user_id, updated_at desc);

create table tests (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade,
  lesson_id uuid references lessons(id) on delete set null,
  title text not null,
  description text not null default '',
  kind text not null default 'topic' check (kind in ('topic', 'subject', 'mock', 'previous_year', 'quiz')),
  subject text not null default '',
  duration_minutes integer not null default 30 check (duration_minutes > 0),
  marks_correct numeric(6,2) not null default 1,
  negative_marks numeric(6,2) not null default 0 check (negative_marks >= 0),
  shuffle_questions boolean not null default false,
  shuffle_options boolean not null default false,
  max_attempts integer not null default 0,
  review_mode text not null default 'immediate' check (review_mode in ('immediate', 'after_close', 'never')),
  available_from timestamptz,
  available_until timestamptz,
  published boolean not null default false,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create index tests_course_idx on tests (course_id, published);

create table questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references tests(id) on delete cascade,
  prompt text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index >= 0),
  explanation text not null default '',
  subject text not null default '',
  marks numeric(6,2),
  negative_marks numeric(6,2),
  lock_options boolean not null default false,
  position integer not null default 0
);
create index questions_test_idx on questions (test_id, position);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references tests(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  -- Snapshot of questions in the order served, so later edits never change a result.
  paper jsonb not null,
  answers jsonb not null default '{}',
  started_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  auto_submitted boolean not null default false,
  score numeric(8,2),
  max_score numeric(8,2),
  correct_count integer,
  incorrect_count integer,
  unattempted_count integer,
  time_taken_seconds integer,
  breakdown jsonb
);
create unique index attempts_one_open_idx on attempts (test_id, user_id) where submitted_at is null;
create index attempts_user_idx on attempts (user_id, started_at desc);

create table live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  duration_minutes integer not null default 60,
  meeting_url text not null default '',
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index live_classes_start_idx on live_classes (starts_at);
create index live_classes_course_idx on live_classes (course_id);

create sequence enquiry_seq start 1001;

create table enquiries (
  id uuid primary key default gen_random_uuid(),
  ref_no text not null unique default ('ENQ-' || nextval('enquiry_seq')),
  kind text not null default 'course' check (kind in ('course', 'admission', 'contact', 'technical', 'payment', 'other')),
  user_id uuid references users(id) on delete set null,
  course_id uuid references courses(id) on delete set null,
  course_interest text not null default '',
  name text not null,
  mobile text not null,
  email text not null,
  college text not null default '',
  qualification text not null default '',
  message text not null,
  contact_method text not null default 'phone' check (contact_method in ('phone', 'whatsapp', 'email')),
  status text not null default 'new' check (status in ('new', 'contacted', 'follow_up', 'converted', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_status_idx on enquiries (status, created_at desc);
create index enquiries_user_idx on enquiries (user_id);

create table enquiry_notes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  body text not null,
  is_reply boolean not null default false,
  created_at timestamptz not null default now()
);
create index enquiry_notes_idx on enquiry_notes (enquiry_id, created_at);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade,
  title text not null,
  body text not null,
  important boolean not null default false,
  published boolean not null default true,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

-- Durable outbox: every email / WhatsApp message is recorded before sending.
create table outbox (
  id uuid primary key default gen_random_uuid(),
  channel text not null default 'email' check (channel in ('email', 'whatsapp')),
  event text not null,
  recipient text not null,
  subject text not null default '',
  body text not null default '',
  payload jsonb not null default '{}',
  sensitive boolean not null default false,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  last_error text not null default '',
  dedupe_key text unique,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index outbox_queue_idx on outbox (status, next_attempt_at);

create table faqs (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade,
  question text not null,
  answer text not null,
  position integer not null default 0,
  published boolean not null default true
);

create table banners (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  link_url text not null default '',
  link_label text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  context text not null default '',
  quote text not null,
  verified boolean not null default false,
  verified_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  category text not null default 'Study Guides',
  author_name text not null default '',
  cover_url text not null default '',
  cover_alt text not null default '',
  meta_description text not null default '',
  published boolean not null default false,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

create table audit_logs (
  id bigserial primary key,
  actor_id uuid references users(id) on delete set null,
  actor_email text not null default '',
  action text not null,
  entity text not null default '',
  entity_id text not null default '',
  detail jsonb not null default '{}',
  ip text not null default '',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on audit_logs (created_at desc);

create table error_logs (
  id bigserial primary key,
  source text not null,
  message text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index error_logs_created_idx on error_logs (created_at desc);

-- Reserved for planned expansion (bundles, subscriptions, translations).
create table bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  price_paise integer not null,
  billing_interval text not null default 'once' check (billing_interval in ('once', 'month', 'year')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);
create table bundle_courses (
  bundle_id uuid not null references bundles(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  primary key (bundle_id, course_id)
);
create table translations (
  entity text not null,
  entity_id uuid not null,
  locale text not null,
  fields jsonb not null default '{}',
  primary key (entity, entity_id, locale)
);
create index lessons_video_idx on lessons (video_ref) where video_provider = 'file';
