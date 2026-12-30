import { randomInt } from "node:crypto";
import { db, type Db } from "./db";
import type { User } from "./auth";
import { ACTIVE_ENROLMENT, canAccessCourse, canManageCourse } from "./access";
import { AppError, forbidden, notFoundError } from "./errors";

export interface Test {
  id: string; course_id: string | null; lesson_id: string | null; title: string; description: string; kind: string; subject: string;
  duration_minutes: number; marks_correct: number; negative_marks: number; shuffle_questions: boolean; shuffle_options: boolean;
  max_attempts: number; review_mode: "immediate" | "after_close" | "never"; available_from: Date | null; available_until: Date | null; published: boolean;
}
export interface PaperQuestion { id: string; prompt: string; options: string[]; correct: number; explanation: string; subject: string; marks: number; negative: number }
export interface Breakdown { subject: string; total: number; correct: number; incorrect: number; unattempted: number; score: number; max: number }
export interface Attempt {
  id: string; test_id: string; user_id: string; paper: PaperQuestion[]; answers: Record<string, number>;
  started_at: Date; deadline_at: Date; submitted_at: Date | null; auto_submitted: boolean;
  score: number | null; max_score: number | null; correct_count: number | null; incorrect_count: number | null;
  unattempted_count: number | null; time_taken_seconds: number | null; breakdown: Breakdown[] | null;
}

const GRACE_MS = 10000;
const round = (n: number) => Math.round(n * 100) / 100;

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildPaper(test: Test, questions: any[]): PaperQuestion[] {
  const paper = questions.map((q) => {
    let order = (q.options as string[]).map((_, i) => i);
    if (test.shuffle_options && !q.lock_options) order = shuffle(order);
    return {
      id: q.id, prompt: q.prompt, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct_index),
      explanation: q.explanation, subject: q.subject || test.subject || "General",
      marks: Number(q.marks ?? test.marks_correct), negative: Number(q.negative_marks ?? test.negative_marks),
    };
  });
  return test.shuffle_questions ? shuffle(paper) : paper;
}

export function evaluate(paper: PaperQuestion[], answers: Record<string, number>) {
  const groups = new Map<string, Breakdown>();
  const total = { score: 0, max: 0, correct: 0, incorrect: 0, unattempted: 0 };
  for (const q of paper) {
    const g = groups.get(q.subject) ?? { subject: q.subject, total: 0, correct: 0, incorrect: 0, unattempted: 0, score: 0, max: 0 };
    groups.set(q.subject, g);
    const a = answers[q.id];
    const kind = a === undefined || a === null ? "unattempted" : a === q.correct ? "correct" : "incorrect";
    const delta = kind === "correct" ? q.marks : kind === "incorrect" ? -q.negative : 0;
    g.total++; g[kind]++; g.score = round(g.score + delta); g.max = round(g.max + q.marks);
    total[kind]++; total.score = round(total.score + delta); total.max = round(total.max + q.marks);
  }
  return { ...total, breakdown: [...groups.values()] };
}

export function availability(t: Pick<Test, "available_from" | "available_until">, now = Date.now()): "upcoming" | "open" | "closed" {
  if (t.available_from && +new Date(t.available_from) > now) return "upcoming";
  if (t.available_until && +new Date(t.available_until) <= now) return "closed";
  return "open";
}

export function reviewAllowed(t: Pick<Test, "review_mode" | "available_until">) {
  if (t.review_mode === "immediate") return true;
  if (t.review_mode === "after_close") return !!t.available_until && +new Date(t.available_until) <= Date.now();
  return false;
}

export async function canTakeTest(user: User, t: Test) {
  if (await canManageCourse(user, t.course_id)) return true;
  if (!t.published) return false;
  return t.course_id === null || canAccessCourse(user, t.course_id);
}

export async function availableTests(userId: string) {
  return db.query<Test & { course_title: string | null; question_count: number; attempts: number; best: number | null; open_attempt: string | null }>(
    `select t.*, c.title as course_title,
       (select count(*) from questions q where q.test_id = t.id)::int as question_count,
       (select count(*) from attempts a where a.test_id = t.id and a.user_id = $1 and a.submitted_at is not null)::int as attempts,
       (select max(case when a.max_score > 0 then round(a.score * 100 / a.max_score, 1) end) from attempts a where a.test_id = t.id and a.user_id = $1) as best,
       (select a.id from attempts a where a.test_id = t.id and a.user_id = $1 and a.submitted_at is null) as open_attempt
     from tests t left join courses c on c.id = t.course_id
     where t.published and exists (select 1 from questions q where q.test_id = t.id)
       and (t.course_id is null or exists (select 1 from enrolments e where e.course_id = t.course_id and e.user_id = $1 and ${ACTIVE_ENROLMENT}))
     order by t.created_at desc`,
    [userId],
  );
}

async function finalize(t: Db, a: Attempt, auto: boolean): Promise<Attempt> {
  if (a.submitted_at) return a;
  const r = evaluate(a.paper, a.answers);
  const end = Math.min(Date.now(), +a.deadline_at);
  const taken = Math.max(0, Math.round((end - +a.started_at) / 1000));
  return (await t.one<Attempt>(
    `update attempts set submitted_at = $2, auto_submitted = $3, score = $4, max_score = $5, correct_count = $6, incorrect_count = $7,
       unattempted_count = $8, time_taken_seconds = $9, breakdown = $10::jsonb where id = $1 returning *`,
    [a.id, new Date(end), auto, r.score, r.max, r.correct, r.incorrect, r.unattempted, taken, JSON.stringify(r.breakdown)],
  ))!;
}

/** Submits attempts whose time ran out while the student was away. */
export async function finalizeExpired(userId?: string) {
  await db.tx(async (t) => {
    const rows = await t.query<Attempt>(
      `select * from attempts where submitted_at is null and deadline_at < now() - interval '10 seconds' and ($1::uuid is null or user_id = $1) limit 200 for update skip locked`,
      [userId ?? null],
    );
    for (const a of rows) await finalize(t, a, true);
  });
}

export async function startAttempt(user: User, testId: string): Promise<string> {
  const test = await db.one<Test>("select * from tests where id = $1", [testId]);
  if (!test) throw notFoundError("Test not found.");
  if (!(await canTakeTest(user, test))) throw forbidden("This test is available to enrolled students only.");
  await finalizeExpired(user.id);
  return db.tx(async (t) => {
    await t.query("select id from users where id = $1 for update", [user.id]);
    const open = await t.one<{ id: string }>("select id from attempts where test_id = $1 and user_id = $2 and submitted_at is null", [testId, user.id]);
    if (open) return open.id;
    const state = availability(test);
    if (state !== "open") throw new AppError(state === "upcoming" ? "This test has not opened yet." : "This test has closed.");
    const done = (await t.one<{ n: number }>("select count(*)::int as n from attempts where test_id = $1 and user_id = $2", [testId, user.id]))!.n;
    if (test.max_attempts > 0 && done >= test.max_attempts) throw new AppError("You have used all attempts for this test.");
    const questions = await t.query("select * from questions where test_id = $1 order by position, id", [testId]);
    if (!questions.length) throw new AppError("This test has no questions yet.");
    let deadline = Date.now() + test.duration_minutes * 60000;
    if (test.available_until) deadline = Math.min(deadline, +test.available_until);
    const row = await t.one<{ id: string }>(
      "insert into attempts (test_id, user_id, paper, deadline_at) values ($1,$2,$3::jsonb,$4) returning id",
      [testId, user.id, JSON.stringify(buildPaper(test, questions)), new Date(deadline)],
    );
    return row!.id;
  });
}

function clean(paper: PaperQuestion[], answers: Record<string, number | null>) {
  const out: Record<string, number> = {};
  for (const q of paper) {
    const a = answers[q.id];
    if (Number.isInteger(a) && a! >= 0 && a! < q.options.length) out[q.id] = a!;
  }
  return out;
}

export async function saveAnswers(userId: string, attemptId: string, answers: Record<string, number | null>, submit: boolean) {
  return db.tx(async (t) => {
    const a = await t.one<Attempt>("select * from attempts where id = $1 and user_id = $2 for update", [attemptId, userId]);
    if (!a) throw notFoundError("Attempt not found.");
    if (a.submitted_at) return { submitted: true };
    const late = Date.now() > +a.deadline_at + GRACE_MS;
    if (late) {
      await finalize(t, a, true);
      return { submitted: true };
    }
    a.answers = clean(a.paper, answers);
    await t.query("update attempts set answers = $2::jsonb where id = $1", [a.id, JSON.stringify(a.answers)]);
    if (!submit) return { submitted: false };
    await finalize(t, a, Date.now() >= +a.deadline_at - 2000);
    return { submitted: true };
  });
}

export async function getAttempt(userId: string, attemptId: string) {
  await finalizeExpired(userId);
  const attempt = await db.one<Attempt>("select * from attempts where id = $1 and user_id = $2", [attemptId, userId]);
  if (!attempt) return null;
  const test = (await db.one<Test>("select * from tests where id = $1", [attempt.test_id]))!;
  return { attempt, test };
}

/** The only shape of an in-progress paper that may reach the browser. */
export const publicPaper = (paper: PaperQuestion[]) => paper.map(({ id, prompt, options, subject, marks, negative }) => ({ id, prompt, options, subject, marks, negative }));

export const percent = (score: number | null, max: number | null) => (max ? Math.round(((score ?? 0) / max) * 1000) / 10 : 0);
