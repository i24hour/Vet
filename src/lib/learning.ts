import { db } from "./db";
import type { User } from "./auth";
import { ACTIVE_ENROLMENT, assertLessonAccess, canManageCourse, hasEnrolment } from "./access";
import { AppError, forbidden, notFoundError } from "./errors";
import { randomToken } from "./crypto";
import { getSettings } from "./settings";
import type { Breakdown } from "./exams";

export interface Course {
  id: string; slug: string; title: string; short_description: string; description: string; category: string; subject: string; exam: string;
  language: string; audience: string; thumbnail_url: string; thumbnail_alt: string; price_paise: number; price_confirmed: boolean;
  syllabus_verified: boolean; validity_days: number | null; status: "draft" | "published" | "archived"; featured: boolean; sort_order: number;
  objectives: string; outcomes: string; syllabus: string; syllabus_note: string; features: string; lectures_info: string; materials_info: string;
  tests_info: string; live_info: string; certificate_enabled: boolean; meta_title: string; meta_description: string; merged_into: string | null;
  created_at: Date; updated_at: Date;
}
export interface Lesson {
  id: string; chapter_id: string; title: string; summary: string; body: string; video_provider: "none" | "bunny" | "file"; video_ref: string;
  video_low_ref: string; duration_minutes: number; practice: string; is_preview: boolean; published: boolean; position: number;
}
export interface OutlineLesson { id: string; chapter_id: string; title: string; summary: string; duration_minutes: number; is_preview: boolean; published: boolean; has_video: boolean; completed?: boolean }
export interface Chapter { id: string; module_id: string; title: string; position: number; lessons: OutlineLesson[] }
export interface Module { id: string; course_id: string; title: string; description: string; position: number; chapters: Chapter[] }

export const listCourses = () => db.query<Course>("select * from courses where status = 'published' order by sort_order, title");
export const courseBySlug = (slug: string) => db.one<Course>("select * from courses where slug = $1", [slug]);

/** Course outline without any lesson content. */
export async function outline(courseId: string, opts: { userId?: string; includeDrafts?: boolean } = {}): Promise<Module[]> {
  const [modules, chapters, lessons] = await Promise.all([
    db.query<Module>("select * from modules where course_id = $1 order by position, title", [courseId]),
    db.query<Chapter>("select ch.* from chapters ch join modules m on m.id = ch.module_id where m.course_id = $1 order by ch.position, ch.title", [courseId]),
    db.query<OutlineLesson>(
      `select l.id, l.chapter_id, l.title, l.summary, l.duration_minutes, l.is_preview, l.published, l.video_provider <> 'none' as has_video,
         (p.completed_at is not null) as completed
       from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id
       left join lesson_progress p on p.lesson_id = l.id and p.user_id = $2
       where m.course_id = $1 and (l.published or $3) order by l.position, l.created_at`,
      [courseId, opts.userId ?? null, !!opts.includeDrafts],
    ),
  ]);
  return modules.map((m) => ({ ...m, chapters: chapters.filter((c) => c.module_id === m.id).map((c) => ({ ...c, lessons: lessons.filter((l) => l.chapter_id === c.id) })) }));
}
export const flatLessons = (mods: Module[]) => mods.flatMap((m) => m.chapters.flatMap((c) => c.lessons));

export interface EnrolledCourse extends Course {
  enrolment_id: string; enrolment_status: string; source: string; starts_at: Date; expires_at: Date | null; active: boolean;
  total_lessons: number; completed_lessons: number; progress: number; last_lesson_id: string | null; last_activity: Date | null;
  completed_at: Date | null; certificate_no: string | null; note: string;
}

export async function myCourses(userId: string): Promise<EnrolledCourse[]> {
  const rows = await db.query<EnrolledCourse>(
    `select c.*, e.id as enrolment_id, e.status as enrolment_status, e.source, e.starts_at, e.expires_at, e.completed_at, e.certificate_no, e.note,
       (${ACTIVE_ENROLMENT}) as active,
       coalesce(s.total, 0)::int as total_lessons, coalesce(s.done, 0)::int as completed_lessons, s.last_activity,
       (select p.lesson_id from lesson_progress p join lessons l on l.id = p.lesson_id join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id
         where p.user_id = e.user_id and m.course_id = c.id and l.published order by p.updated_at desc limit 1) as last_lesson_id
     from enrolments e join courses c on c.id = e.course_id
     left join lateral (
       select count(*) as total, count(p.completed_at) as done, max(p.updated_at) as last_activity
       from modules m join chapters ch on ch.module_id = m.id join lessons l on l.chapter_id = ch.id and l.published
       left join lesson_progress p on p.lesson_id = l.id and p.user_id = e.user_id where m.course_id = c.id
     ) s on true
     where e.user_id = $1 order by (${ACTIVE_ENROLMENT}) desc, s.last_activity desc nulls last, e.created_at desc`,
    [userId],
  );
  return rows.map((r) => ({ ...r, progress: r.total_lessons ? Math.round((r.completed_lessons / r.total_lessons) * 100) : 0 }));
}

export async function saveProgress(user: User, lessonId: string, i: { position?: number; completed?: boolean }) {
  const lesson = await assertLessonAccess(user, lessonId);
  const enrolled = await hasEnrolment(user.id, lesson.course_id);
  if (!enrolled && !(await canManageCourse(user, lesson.course_id))) throw forbidden("Enrol in this course to track progress.");
  await db.query(
    `insert into lesson_progress (user_id, lesson_id, position_seconds, completed_at) values ($1,$2,coalesce($3::int,0), case when $4::boolean then now() end)
     on conflict (user_id, lesson_id) do update set position_seconds = coalesce($3::int, lesson_progress.position_seconds), updated_at = now(),
       completed_at = case when $4::boolean is null then lesson_progress.completed_at when $4::boolean then coalesce(lesson_progress.completed_at, now()) else null end`,
    [user.id, lessonId, i.position ?? null, i.completed ?? null],
  );
  if (i.completed && enrolled) await checkCompletion(user.id, lesson.course_id);
}

async function checkCompletion(userId: string, courseId: string) {
  const r = await db.one<{ total: number; done: number; cert: boolean }>(
    `select count(l.id)::int as total, count(p.completed_at)::int as done, bool_or(c.certificate_enabled) as cert
     from courses c join modules m on m.course_id = c.id join chapters ch on ch.module_id = m.id join lessons l on l.chapter_id = ch.id and l.published
     left join lesson_progress p on p.lesson_id = l.id and p.user_id = $1 where c.id = $2`,
    [userId, courseId],
  );
  if (!r || !r.total || r.done < r.total) return;
  const certs = r.cert && (await getSettings()).certificates_enabled === "true";
  const no = certs ? `TOP-C-${new Date().getFullYear()}-${randomToken(6).replace(/[-_]/g, "X").toUpperCase()}` : null;
  const row = await db.one(
    `update enrolments set completed_at = coalesce(completed_at, now()), certificate_no = coalesce(certificate_no, $3)
     where user_id = $1 and course_id = $2 and (completed_at is null or (certificate_no is null and $3::text is not null)) returning id`,
    [userId, courseId, no],
  );
  if (row && no) await db.query("insert into notifications (user_id, title, body, link) values ($1, 'Certificate issued', 'Congratulations on completing your course.', $2)", [userId, `/certificates/${no}`]);
}

export interface LiveClass { id: string; course_id: string; title: string; description: string; starts_at: Date; duration_minutes: number; meeting_url: string; status: "scheduled" | "cancelled"; course_title: string }

/** Never includes the meeting link; students join through /api/live/[id]/join. */
export const myLiveClasses = (userId: string, past = false) =>
  db.query<Omit<LiveClass, "meeting_url"> & { has_link: boolean }>(
    `select lc.id, lc.course_id, lc.title, lc.description, lc.starts_at, lc.duration_minutes, lc.status, c.title as course_title, lc.meeting_url <> '' as has_link
     from live_classes lc join courses c on c.id = lc.course_id
     where exists (select 1 from enrolments e where e.course_id = lc.course_id and e.user_id = $1 and ${ACTIVE_ENROLMENT})
       and (lc.starts_at + make_interval(mins => lc.duration_minutes) < now()) = $2
     order by case when $2 then null else lc.starts_at end asc, lc.starts_at desc limit 50`,
    [userId, past],
  );

export const JOIN_EARLY_MIN = 15;

export async function joinLink(user: User, classId: string) {
  const lc = await db.one<LiveClass>("select * from live_classes where id = $1", [classId]);
  if (!lc) throw notFoundError("Class not found.");
  const staff = await canManageCourse(user, lc.course_id);
  if (!staff && !(await hasEnrolment(user.id, lc.course_id))) throw forbidden("This class is for enrolled students only.");
  if (lc.status === "cancelled") throw new AppError("This class has been cancelled.");
  if (!lc.meeting_url) throw new AppError("The meeting link has not been added yet.");
  const now = Date.now();
  if (!staff && now < +lc.starts_at - JOIN_EARLY_MIN * 60000) throw new AppError(`You can join ${JOIN_EARLY_MIN} minutes before the class starts.`);
  if (!staff && now > +lc.starts_at + (lc.duration_minutes + 30) * 60000) throw new AppError("This class has ended.");
  return lc.meeting_url;
}

export const myAnnouncements = (userId: string) =>
  db.query(
    `select a.*, c.title as course_title from announcements a left join courses c on c.id = a.course_id
     where a.published and (a.course_id is null or exists (select 1 from enrolments e where e.course_id = a.course_id and e.user_id = $1 and ${ACTIVE_ENROLMENT}))
     order by a.important desc, a.created_at desc limit 20`,
    [userId],
  );

export const myResources = (userId: string) =>
  db.query(
    `select r.id, r.title, r.kind, r.downloadable, r.lesson_id, c.title as course_title, c.slug, l.title as lesson_title
     from resources r join courses c on c.id = r.course_id left join lessons l on l.id = r.lesson_id
     where (l.id is null or l.published) and exists (select 1 from enrolments e where e.course_id = r.course_id and e.user_id = $1 and ${ACTIVE_ENROLMENT})
     order by c.title, r.created_at desc`,
    [userId],
  );

export async function performance(userId: string) {
  const attempts = await db.query<{ id: string; test_id: string; title: string; kind: string; score: number; max_score: number; correct_count: number; incorrect_count: number; unattempted_count: number; time_taken_seconds: number; submitted_at: Date; breakdown: Breakdown[]; pct: number }>(
    `select a.id, a.test_id, t.title, t.kind, a.score, a.max_score, a.correct_count, a.incorrect_count, a.unattempted_count, a.time_taken_seconds, a.submitted_at, a.breakdown,
       (case when a.max_score > 0 then round(a.score * 100 / a.max_score, 1) else 0 end)::float as pct
     from attempts a join tests t on t.id = a.test_id where a.user_id = $1 and a.submitted_at is not null order by a.submitted_at desc limit 200`,
    [userId],
  );
  const subjects = new Map<string, { subject: string; total: number; correct: number; incorrect: number }>();
  for (const a of attempts) for (const b of a.breakdown ?? []) {
    const s = subjects.get(b.subject) ?? { subject: b.subject, total: 0, correct: 0, incorrect: 0 };
    s.total += b.total; s.correct += b.correct; s.incorrect += b.incorrect;
    subjects.set(b.subject, s);
  }
  const correct = attempts.reduce((n, a) => n + a.correct_count, 0);
  const tried = correct + attempts.reduce((n, a) => n + a.incorrect_count, 0);
  return {
    attempts,
    average: attempts.length ? Math.round((attempts.reduce((n, a) => n + a.pct, 0) / attempts.length) * 10) / 10 : 0,
    best: attempts.length ? Math.max(...attempts.map((a) => a.pct)) : 0,
    accuracy: tried ? Math.round((correct / tried) * 100) : 0,
    subjects: [...subjects.values()].map((s) => ({ ...s, pct: s.total ? Math.round((s.correct / s.total) * 100) : 0 })).sort((a, b) => b.pct - a.pct),
  };
}
