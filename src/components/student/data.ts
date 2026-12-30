import "server-only";
import { db } from "@/lib/db";
import type { User } from "@/lib/auth";
import { ACTIVE_ENROLMENT, isUuid } from "@/lib/access";
import { availability, canTakeTest, type Test } from "@/lib/exams";

export async function unreadCount(userId: string) {
  return (await db.one<{ n: number }>("select count(*)::int as n from notifications where user_id = $1 and read_at is null", [userId]))?.n ?? 0;
}

export async function purchasedOrders(userId: string) {
  return db.query<{
    id: string; course_id: string; course_title: string; amount_paise: number; status: string; receipt_no: string | null;
    paid_at: Date | null; created_at: Date; slug: string;
  }>(
    `select o.id, o.course_id, o.course_title, o.amount_paise, o.status, o.receipt_no, o.paid_at, o.created_at, c.slug
     from orders o join courses c on c.id = o.course_id
     where o.user_id = $1 and o.status in ('successful', 'refunded')
     order by o.created_at desc`,
    [userId],
  );
}

export async function myOrders(userId: string) {
  return db.query<{
    id: string; course_title: string; amount_paise: number; status: string; receipt_no: string | null;
    refund_status: string; created_at: Date; paid_at: Date | null; slug: string;
  }>(
    `select o.id, o.course_title, o.amount_paise, o.status, o.receipt_no, o.refund_status, o.created_at, o.paid_at, c.slug
     from orders o join courses c on c.id = o.course_id where o.user_id = $1 order by o.created_at desc`,
    [userId],
  );
}

export async function ownOrder(userId: string, orderId: string) {
  if (!isUuid(orderId)) return null;
  return db.one<{
    id: string; user_id: string; course_id: string; course_title: string; validity_days: number | null;
    list_price_paise: number; discount_paise: number; amount_paise: number; currency: string;
    coupon_code: string; status: "pending" | "successful" | "failed" | "cancelled" | "refunded";
    gateway: string; gateway_payment_id: string | null; method: string; failure_reason: string;
    receipt_no: string | null; refund_status: "none" | "requested" | "processing" | "processed" | "rejected";
    refund_reason: string; refund_requested_at: Date | null; refunded_at: Date | null; paid_at: Date | null; created_at: Date;
    slug: string;
  }>(
    `select o.*, c.slug from orders o join courses c on c.id = o.course_id where o.id = $1 and o.user_id = $2`,
    [orderId, userId],
  );
}

export async function myNotifications(userId: string) {
  return db.query<{ id: string; title: string; body: string; link: string; read_at: Date | null; created_at: Date }>(
    "select id, title, body, link, read_at, created_at from notifications where user_id = $1 order by created_at desc limit 100",
    [userId],
  );
}

export async function myCertificates(userId: string) {
  return db.query<{ certificate_no: string; completed_at: Date; title: string; slug: string }>(
    `select e.certificate_no, e.completed_at, c.title, c.slug
     from enrolments e join courses c on c.id = e.course_id
     where e.user_id = $1 and e.certificate_no is not null
     order by e.completed_at desc nulls last`,
    [userId],
  );
}

export async function certificateByNo(no: string) {
  if (!no || no.length > 80) return null;
  return db.one<{ certificate_no: string; completed_at: Date; full_name: string; title: string; slug: string; status: string }>(
    `select e.certificate_no, e.completed_at, u.full_name, c.title, c.slug, e.status
     from enrolments e join users u on u.id = e.user_id join courses c on c.id = e.course_id
     where e.certificate_no = $1`,
    [no],
  );
}

export async function mySessions(userId: string) {
  return db.query<{ id: string; kind: string; user_agent: string; ip: string; created_at: Date; last_seen_at: Date; expires_at: Date }>(
    `select id, kind, user_agent, ip, created_at, last_seen_at, expires_at from sessions
     where user_id = $1 and expires_at > now() order by last_seen_at desc`,
    [userId],
  );
}

export async function myEnquiries(userId: string) {
  const rows = await db.query<{
    id: string; ref_no: string; kind: string; course_interest: string; message: string; status: string; created_at: Date;
  }>("select id, ref_no, kind, course_interest, message, status, created_at from enquiries where user_id = $1 order by created_at desc", [userId]);
  if (!rows.length) return [];
  const notes = await db.query<{ enquiry_id: string; body: string; is_reply: boolean; created_at: Date }>(
    `select n.enquiry_id, n.body, n.is_reply, n.created_at from enquiry_notes n
     join enquiries e on e.id = n.enquiry_id where e.user_id = $1 and n.is_reply order by n.created_at`,
    [userId],
  );
  return rows.map((e) => ({ ...e, replies: notes.filter((n) => n.enquiry_id === e.id) }));
}

export async function publishedCoursesForForm() {
  return db.query<{ id: string; title: string }>("select id, title from courses where status = 'published' order by title");
}

export async function testForStudent(user: User, testId: string) {
  if (!isUuid(testId)) return null;
  const test = await db.one<Test & { course_title: string | null; course_slug: string | null; question_count: number }>(
    `select t.*, c.title as course_title, c.slug as course_slug,
       (select count(*) from questions q where q.test_id = t.id)::int as question_count
     from tests t left join courses c on c.id = t.course_id where t.id = $1`,
    [testId],
  );
  if (!test) return null;
  if (!(await canTakeTest(user, test))) return null;
  const attempts = await db.query<{
    id: string; started_at: Date; submitted_at: Date | null; auto_submitted: boolean;
    score: number | null; max_score: number | null; correct_count: number | null; incorrect_count: number | null;
    unattempted_count: number | null; time_taken_seconds: number | null;
  }>(
    `select id, started_at, submitted_at, auto_submitted, score, max_score, correct_count, incorrect_count, unattempted_count, time_taken_seconds
     from attempts where test_id = $1 and user_id = $2 order by started_at desc`,
    [testId, user.id],
  );
  return { test, attempts, state: availability(test) };
}

export async function lessonQuiz(lessonId: string) {
  return db.one<{ id: string; title: string; duration_minutes: number }>(
    "select id, title, duration_minutes from tests where lesson_id = $1 and published order by created_at desc limit 1",
    [lessonId],
  );
}

export async function lessonResources(lessonId: string, courseId: string, includeCourseLevel = true) {
  return db.query<{ id: string; title: string; kind: string; downloadable: boolean }>(
    includeCourseLevel
      ? `select id, title, kind, downloadable from resources
         where lesson_id = $1 or (course_id = $2 and lesson_id is null) order by created_at`
      : `select id, title, kind, downloadable from resources where lesson_id = $1 order by created_at`,
    includeCourseLevel ? [lessonId, courseId] : [lessonId],
  );
}

export async function lessonProgress(userId: string, lessonId: string) {
  return db.one<{ position_seconds: number; completed_at: Date | null }>(
    "select position_seconds, completed_at from lesson_progress where user_id = $1 and lesson_id = $2",
    [userId, lessonId],
  );
}

export async function courseLesson(lessonId: string) {
  if (!isUuid(lessonId)) return null;
  return db.one<{
    id: string; chapter_id: string; title: string; summary: string; body: string; video_provider: "none" | "bunny" | "file";
    video_ref: string; video_low_ref: string; duration_minutes: number; practice: string; is_preview: boolean; published: boolean;
    course_id: string; slug: string; course_title: string; course_status: string;
  }>(
    `select l.id, l.chapter_id, l.title, l.summary, l.body, l.video_provider, l.video_ref, l.video_low_ref, l.duration_minutes, l.practice,
            l.is_preview, l.published, m.course_id, c.slug, c.title as course_title, c.status as course_status
     from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id join courses c on c.id = m.course_id
     where l.id = $1`,
    [lessonId],
  );
}

export async function followCourseSlug(slug: string) {
  const course = await db.one<{ id: string; slug: string; title: string; status: string; merged_into: string | null; thumbnail_url: string; thumbnail_alt: string; price_paise: number; price_confirmed: boolean; syllabus_verified: boolean; validity_days: number | null; short_description: string }>(
    "select id, slug, title, status, merged_into, thumbnail_url, thumbnail_alt, price_paise, price_confirmed, syllabus_verified, validity_days, short_description from courses where slug = $1",
    [slug],
  );
  if (!course) return null;
  if (!course.merged_into) return course;
  return db.one<typeof course>("select id, slug, title, status, merged_into, thumbnail_url, thumbnail_alt, price_paise, price_confirmed, syllabus_verified, validity_days, short_description from courses where id = $1", [course.merged_into]);
}

export { ACTIVE_ENROLMENT };
