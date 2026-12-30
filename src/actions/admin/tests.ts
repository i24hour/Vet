import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { assertManageCourse } from "@/lib/access";
import { AppError, notFoundError } from "@/lib/errors";
import { announceTest } from "@/lib/jobs";
import { audit } from "@/lib/monitor";
import { parseQuestionImport } from "@/lib/admin/questions";
import { requireTest } from "@/lib/admin/guard";
import { bool, id, int, num, optional, optionalDate, optionalId, optionalNum, text } from "@/lib/validate";
import { can } from "@/lib/rbac";
import type { User } from "@/lib/auth";

const testSchema = z.object({
  id: optionalId,
  course_id: optionalId,
  lesson_id: optionalId,
  title: text(200, 2, "Title"),
  description: optional(4000),
  kind: z.enum(["topic", "subject", "mock", "previous_year", "quiz"]),
  subject: optional(80),
  duration_minutes: int(1, 600, "Duration"),
  marks_correct: num(0, 100, "Marks for a correct answer"),
  negative_marks: num(0, 100, "Negative marks"),
  shuffle_questions: bool,
  shuffle_options: bool,
  max_attempts: int(0, 100, "Max attempts"),
  review_mode: z.enum(["immediate", "after_close", "never"]),
  available_from: optionalDate,
  available_until: optionalDate,
});

async function assertTestCourse(user: User, courseId: string | null) {
  if (!courseId) {
    if (!can(user.role, "courses")) throw new AppError("Academy-wide tests can only be managed by an administrator.", 403);
    return;
  }
  await assertManageCourse(user, courseId);
}

const optionsSchema = z.array(text(500, 1, "Option")).min(4, "Add at least 4 options").max(8, "Use at most 8 options");

export const testAdminActions: Record<string, Action> = {
  "admin.test.save": action("content", testSchema, async (i, { user, ip }) => {
    await assertTestCourse(user, i.course_id);
    if (i.available_from && i.available_until && i.available_until <= i.available_from) throw new AppError("The closing time must be after the opening time.", 400, { available_until: "Choose a later time" });
    if (i.lesson_id) {
      const lesson = await db.one<{ course_id: string }>(
        `select m.course_id from lessons l join chapters ch on ch.id = l.chapter_id join modules m on m.id = ch.module_id where l.id = $1`,
        [i.lesson_id],
      );
      if (!lesson) throw notFoundError("Lesson not found.");
      if (i.course_id && lesson.course_id !== i.course_id) throw new AppError("That lesson does not belong to the selected course.");
      await assertManageCourse(user, lesson.course_id);
    }
    const vals = [i.course_id, i.lesson_id, i.title, i.description, i.kind, i.subject, i.duration_minutes, i.marks_correct, i.negative_marks,
      i.shuffle_questions, i.shuffle_options, i.max_attempts, i.review_mode, i.available_from, i.available_until];
    if (i.id) {
      await requireTest(user, i.id);
      await db.query(
        `update tests set course_id=$2, lesson_id=$3, title=$4, description=$5, kind=$6, subject=$7, duration_minutes=$8, marks_correct=$9,
           negative_marks=$10, shuffle_questions=$11, shuffle_options=$12, max_attempts=$13, review_mode=$14, available_from=$15, available_until=$16
         where id=$1`,
        [i.id, ...vals],
      );
      await audit(user, "test.update", "test", i.id, { title: i.title }, ip);
      return { message: "Test saved.", redirect: `/admin/tests/${i.id}` };
    }
    const row = await db.one<{ id: string }>(
      `insert into tests (course_id, lesson_id, title, description, kind, subject, duration_minutes, marks_correct, negative_marks,
         shuffle_questions, shuffle_options, max_attempts, review_mode, available_from, available_until)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
      vals,
    );
    await audit(user, "test.create", "test", row!.id, { title: i.title }, ip);
    return { message: "Test created.", redirect: `/admin/tests/${row!.id}` };
  }),

  "admin.test.publish": action("content", z.object({ id }), async (i, { user, ip }) => {
    const test = await requireTest(user, i.id);
    const n = (await db.one<{ n: number }>("select count(*)::int as n from questions where test_id = $1", [i.id]))!.n;
    if (!n) throw new AppError("Add at least one question before publishing.");
    await db.query("update tests set published = true where id = $1", [i.id]);
    await announceTest(i.id);
    await audit(user, "test.publish", "test", i.id, { title: test.title }, ip);
    return { message: "Test published." };
  }),
  "admin.test.unpublish": action("content", z.object({ id }), async (i, { user, ip }) => {
    await requireTest(user, i.id);
    await db.query("update tests set published = false where id = $1", [i.id]);
    await audit(user, "test.unpublish", "test", i.id, {}, ip);
    return { message: "Test unpublished." };
  }),
  "admin.test.duplicate": action("content", z.object({ id }), async (i, { user, ip }) => {
    const test = await requireTest(user, i.id);
    const copy = await db.tx(async (t) => {
      const row = await t.one<{ id: string }>(
        `insert into tests (course_id, lesson_id, title, description, kind, subject, duration_minutes, marks_correct, negative_marks,
           shuffle_questions, shuffle_options, max_attempts, review_mode, available_from, available_until, published)
         select course_id, lesson_id, title || ' (copy)', description, kind, subject, duration_minutes, marks_correct, negative_marks,
           shuffle_questions, shuffle_options, max_attempts, review_mode, available_from, available_until, false
         from tests where id = $1 returning id`,
        [i.id],
      );
      await t.query(
        `insert into questions (test_id, prompt, options, correct_index, explanation, subject, marks, negative_marks, lock_options, position)
         select $2, prompt, options, correct_index, explanation, subject, marks, negative_marks, lock_options, position from questions where test_id = $1`,
        [i.id, row!.id],
      );
      return row!;
    });
    await audit(user, "test.duplicate", "test", copy.id, { source: test.id }, ip);
    return { message: "Test duplicated as a draft.", redirect: `/admin/tests/${copy.id}` };
  }),
  "admin.test.delete": action("content", z.object({ id }), async (i, { user, ip }) => {
    await requireTest(user, i.id);
    const used = await db.one<{ n: number }>("select count(*)::int as n from attempts where test_id = $1", [i.id]);
    if (used?.n) throw new AppError("This test has attempts. Unpublish it instead of deleting.");
    await db.query("delete from tests where id = $1", [i.id]);
    await audit(user, "test.delete", "test", i.id, {}, ip);
    return { message: "Test deleted.", redirect: "/admin/tests" };
  }),

  "admin.question.save": action("content", z.object({
    id: optionalId, test_id: id, prompt: text(4000, 1, "Question"), options: optionsSchema,
    correct_index: int(0, 7, "Correct answer"), explanation: optional(4000), subject: optional(80),
    marks: optionalNum(0, 100), negative_marks: optionalNum(0, 100), lock_options: bool,
  }), async (i, { user, ip }) => {
    await requireTest(user, i.test_id);
    if (i.correct_index >= i.options.length) throw new AppError("Choose a correct answer that matches an option.", 400, { correct_index: "Invalid correct answer" });
    if (i.id) {
      const row = await db.one(
        `update questions set prompt=$2, options=$3::jsonb, correct_index=$4, explanation=$5, subject=$6, marks=$7, negative_marks=$8, lock_options=$9
         where id=$1 and test_id=$10 returning id`,
        [i.id, i.prompt, JSON.stringify(i.options), i.correct_index, i.explanation, i.subject, i.marks, i.negative_marks, i.lock_options, i.test_id],
      );
      if (!row) throw notFoundError("Question not found.");
      await audit(user, "question.update", "question", i.id, {}, ip);
      return { message: "Question saved." };
    }
    const pos = (await db.one<{ n: number }>("select coalesce(max(position), -1) + 1 as n from questions where test_id = $1", [i.test_id]))!.n;
    const row = await db.one<{ id: string }>(
      `insert into questions (test_id, prompt, options, correct_index, explanation, subject, marks, negative_marks, lock_options, position)
       values ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10) returning id`,
      [i.test_id, i.prompt, JSON.stringify(i.options), i.correct_index, i.explanation, i.subject, i.marks, i.negative_marks, i.lock_options, pos],
    );
    await audit(user, "question.create", "question", row!.id, { test_id: i.test_id }, ip);
    return { message: "Question added." };
  }),
  "admin.question.delete": action("content", z.object({ id }), async (i, { user, ip }) => {
    const q = await db.one<{ test_id: string }>("select test_id from questions where id = $1", [i.id]);
    if (!q) throw notFoundError("Question not found.");
    await requireTest(user, q.test_id);
    await db.query("delete from questions where id = $1", [i.id]);
    await audit(user, "question.delete", "question", i.id, {}, ip);
    return { message: "Question deleted." };
  }),
  "admin.question.move": action("content", z.object({ id, direction: z.enum(["up", "down"]) }), async (i, { user, ip }) => {
    const q = await db.one<{ test_id: string }>("select test_id from questions where id = $1", [i.id]);
    if (!q) throw notFoundError("Question not found.");
    await requireTest(user, q.test_id);
    const rows = await db.query<{ id: string; position: number }>("select id, position from questions where test_id = $1 order by position, id", [q.test_id]);
    const idx = rows.findIndex((r) => r.id === i.id);
    const j = i.direction === "up" ? idx - 1 : idx + 1;
    if (idx >= 0 && j >= 0 && j < rows.length) {
      await db.tx(async (t) => {
        await t.query("update questions set position = $2 where id = $1", [rows[idx].id, rows[j].position]);
        await t.query("update questions set position = $2 where id = $1", [rows[j].id, rows[idx].position]);
      });
    }
    await audit(user, "question.move", "question", i.id, { direction: i.direction }, ip);
    return { message: "Order updated." };
  }),
  "admin.question.import": action("content", z.object({ test_id: id, raw: text(200000, 1, "Questions") }), async (i, { user, ip }) => {
    await requireTest(user, i.test_id);
    const parsed = parseQuestionImport(i.raw);
    const start = (await db.one<{ n: number }>("select coalesce(max(position), -1) + 1 as n from questions where test_id = $1", [i.test_id]))!.n;
    await db.tx(async (t) => {
      for (let n = 0; n < parsed.length; n++) {
        const q = parsed[n];
        await t.query(
          `insert into questions (test_id, prompt, options, correct_index, explanation, subject, marks, negative_marks, lock_options, position)
           values ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10)`,
          [i.test_id, q.prompt, JSON.stringify(q.options), q.correct_index, q.explanation, q.subject, q.marks, q.negative_marks, q.lock_options, start + n],
        );
      }
    });
    await audit(user, "question.import", "test", i.test_id, { count: parsed.length }, ip);
    return { message: `${parsed.length} question${parsed.length === 1 ? "" : "s"} imported.` };
  }),
};
