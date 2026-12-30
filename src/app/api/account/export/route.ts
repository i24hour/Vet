import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { errorResponse, requestUser } from "@/lib/http";
import { reviewAllowed, type PaperQuestion, type Test } from "@/lib/exams";

function publicPaper(paper: PaperQuestion[]) {
  return paper.map(({ id, prompt, options, subject, marks, negative }) => ({ id, prompt, options, subject, marks, negative }));
}

export async function GET(req: Request) {
  try {
    const user = await requestUser(req);
    if (!user) throw new AppError("Please log in to download your data.", 401);

    const [profile, sessions, enrolments, orders, progress, attempts, notifications, enquiries] = await Promise.all([
      db.one(
        `select id, full_name, email, mobile, role, status, college, qualification, interest, locale, email_verified_at,
                consent_at, marketing_opt_in, whatsapp_opt_in, email_notifications, created_at, updated_at
         from users where id = $1`,
        [user.id],
      ),
      db.query("select id, kind, user_agent, ip, created_at, last_seen_at, expires_at from sessions where user_id = $1 order by created_at desc", [user.id]),
      db.query(
        `select e.id, e.course_id, c.title as course_title, c.slug, e.source, e.status, e.starts_at, e.expires_at, e.completed_at, e.certificate_no, e.created_at
         from enrolments e join courses c on c.id = e.course_id where e.user_id = $1 order by e.created_at desc`,
        [user.id],
      ),
      db.query(
        `select id, course_id, course_title, amount_paise, currency, coupon_code, status, receipt_no, refund_status, paid_at, created_at
         from orders where user_id = $1 order by created_at desc`,
        [user.id],
      ),
      db.query(
        `select p.lesson_id, l.title as lesson_title, p.position_seconds, p.completed_at, p.updated_at
         from lesson_progress p join lessons l on l.id = p.lesson_id where p.user_id = $1 order by p.updated_at desc`,
        [user.id],
      ),
      db.query<{
        id: string; test_id: string; paper: PaperQuestion[]; answers: Record<string, number>; started_at: Date; deadline_at: Date;
        submitted_at: Date | null; auto_submitted: boolean; score: number | null; max_score: number | null;
        correct_count: number | null; incorrect_count: number | null; unattempted_count: number | null; time_taken_seconds: number | null;
        review_mode: Test["review_mode"]; available_until: Date | null;
      }>(`select a.id, a.test_id, a.paper, a.answers, a.started_at, a.deadline_at, a.submitted_at, a.auto_submitted, a.score, a.max_score,
                a.correct_count, a.incorrect_count, a.unattempted_count, a.time_taken_seconds, t.review_mode, t.available_until
         from attempts a join tests t on t.id = a.test_id where a.user_id = $1 order by a.started_at desc`, [user.id]),
      db.query("select id, title, body, link, read_at, created_at from notifications where user_id = $1 order by created_at desc", [user.id]),
      db.query("select id, ref_no, kind, course_interest, message, status, created_at from enquiries where user_id = $1 order by created_at desc", [user.id]),
    ]);

    const payload = {
      exported_at: new Date().toISOString(),
      profile,
      sessions,
      enrolments,
      orders,
      lesson_progress: progress,
      attempts: attempts.map(({ review_mode, available_until, ...a }) => ({
        ...a,
        paper: a.submitted_at && reviewAllowed({ review_mode, available_until }) ? a.paper : publicPaper(a.paper),
      })),
      notifications,
      enquiries,
    };

    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": 'attachment; filename="topically-my-data.json"',
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    return errorResponse(err, "account-export");
  }
}
