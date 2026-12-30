import { db, type Db } from "./db";
import type { User } from "./auth";
import { forbidden, notFoundError } from "./errors";
import { can } from "./rbac";

export const ACTIVE_ENROLMENT = "e.status = 'active' and e.starts_at <= now() and (e.expires_at is null or e.expires_at > now())";

export async function hasEnrolment(userId: string, courseId: string, q: Db = db) {
  return !!(await q.one(`select 1 from enrolments e where e.user_id = $1 and e.course_id = $2 and ${ACTIVE_ENROLMENT}`, [userId, courseId]));
}

/** Admins manage every course; faculty manage only assigned courses. */
export async function canManageCourse(user: Pick<User, "id" | "role"> | null, courseId: string | null, q: Db = db) {
  if (!user) return false;
  if (can(user.role, "courses")) return true;
  if (user.role !== "faculty" || !courseId) return false;
  return !!(await q.one("select 1 from course_faculty where user_id = $1 and course_id = $2", [user.id, courseId]));
}

export async function assertManageCourse(user: User, courseId: string | null, q: Db = db) {
  if (!(await canManageCourse(user, courseId, q))) throw forbidden("You are not assigned to this course.");
}

/** null means every course. */
export async function managedCourseIds(user: User): Promise<string[] | null> {
  if (can(user.role, "courses")) return null;
  return (await db.query<{ course_id: string }>("select course_id from course_faculty where user_id = $1", [user.id])).map((r) => r.course_id);
}

export async function canAccessCourse(user: User | null, courseId: string, q: Db = db) {
  if (!user) return false;
  return (await hasEnrolment(user.id, courseId, q)) || (await canManageCourse(user, courseId, q));
}

export interface LessonAccess { id: string; course_id: string; is_preview: boolean; published: boolean; course_status: string }

export async function lessonCourse(lessonId: string, q: Db = db) {
  return q.one<LessonAccess>(
    `select l.id, m.course_id, l.is_preview, l.published, c.status as course_status
     from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id join courses c on c.id = m.course_id
     where l.id = $1`,
    [lessonId],
  );
}

export async function canAccessLesson(user: User | null, lesson: LessonAccess) {
  if (await canManageCourse(user, lesson.course_id)) return true;
  if (!lesson.published) return false;
  if (lesson.is_preview && lesson.course_status === "published") return true;
  return !!user && (await hasEnrolment(user.id, lesson.course_id));
}

export async function assertLessonAccess(user: User | null, lessonId: string) {
  const lesson = await lessonCourse(lessonId);
  if (!lesson) throw notFoundError("Lesson not found.");
  if (!(await canAccessLesson(user, lesson))) throw forbidden("Enrol in this course to open this lesson.");
  return lesson;
}

export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
