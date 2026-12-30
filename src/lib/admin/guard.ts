import { db } from "@/lib/db";
import type { User } from "@/lib/auth";
import { assertManageCourse, canManageCourse, isUuid } from "@/lib/access";
import { AppError, notFoundError } from "@/lib/errors";
import { can } from "@/lib/rbac";

export async function requireCourse(user: User, courseId: string) {
  if (!isUuid(courseId)) throw notFoundError("Course not found.");
  const course = await db.one("select * from courses where id = $1", [courseId]);
  if (!course) throw notFoundError("Course not found.");
  await assertManageCourse(user, course.id);
  return course;
}

export async function requireLesson(user: User, lessonId: string) {
  if (!isUuid(lessonId)) throw notFoundError("Lesson not found.");
  const row = await db.one<{ id: string; chapter_id: string; course_id: string; slug: string }>(
    `select l.id, l.chapter_id, m.course_id, c.slug
     from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id join courses c on c.id = m.course_id
     where l.id = $1`,
    [lessonId],
  );
  if (!row) throw notFoundError("Lesson not found.");
  await assertManageCourse(user, row.course_id);
  return row;
}

export async function requireTest(user: User, testId: string) {
  if (!isUuid(testId)) throw notFoundError("Test not found.");
  const test = await db.one("select * from tests where id = $1", [testId]);
  if (!test) throw notFoundError("Test not found.");
  if (test.course_id == null) {
    if (!can(user.role, "courses")) throw new AppError("Academy-wide tests can only be managed by an administrator.", 403);
  } else {
    await assertManageCourse(user, test.course_id);
  }
  return test;
}

export async function courseChoices(user: User) {
  if (can(user.role, "courses")) {
    return db.query<{ id: string; title: string; status: string }>("select id, title, status from courses where merged_into is null order by title");
  }
  return db.query<{ id: string; title: string; status: string }>(
    `select c.id, c.title, c.status from courses c join course_faculty f on f.course_id = c.id
     where f.user_id = $1 and c.merged_into is null order by c.title`,
    [user.id],
  );
}

export { canManageCourse };
