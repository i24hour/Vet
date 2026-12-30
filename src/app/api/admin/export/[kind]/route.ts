import { db } from "@/lib/db";
import { isUuid, managedCourseIds } from "@/lib/access";
import { csvResponse, toCsv } from "@/lib/admin/csv";
import { like, sp, type Search } from "@/lib/admin/query";
import { errorPage } from "@/lib/error-page";
import { AppError, forbidden } from "@/lib/errors";
import { requestUser } from "@/lib/http";
import { audit } from "@/lib/monitor";
import { can, isStaff } from "@/lib/rbac";

const KINDS = ["students", "enrolments", "payments", "enquiries", "results"] as const;
type Kind = (typeof KINDS)[number];

function allowed(role: Parameters<typeof can>[0], kind: Kind) {
  if (can(role, "reports")) return true;
  if (kind === "students" || kind === "enrolments") return can(role, "students");
  if (kind === "payments") return can(role, "payments");
  if (kind === "enquiries") return can(role, "enquiries");
  if (kind === "results") return can(role, "content");
  return false;
}

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  try {
    const user = await requestUser(req);
    if (!user) throw new AppError("Please log in to continue.", 401);
    if (!isStaff(user.role)) throw forbidden();
    const { kind: raw } = await params;
    if (!KINDS.includes(raw as Kind)) return new Response("Unknown export.", { status: 404 });
    const kind = raw as Kind;
    if (!allowed(user.role, kind)) throw forbidden();
    const search = Object.fromEntries(new URL(req.url).searchParams) as Search;
    const q = sp(search, "q");

    let csv = "";
    if (kind === "students") {
      const params: unknown[] = [];
      let where = "role = 'student'";
      if (q) { params.push(like(q)); where += " and (full_name ilike $1 escape '\\' or email ilike $1 escape '\\' or mobile ilike $1 escape '\\')"; }
      const rows = await db.query(`select full_name, email, mobile, college, qualification, status, email_verified_at, created_at from users where ${where} order by created_at desc`, params);
      csv = toCsv(["Name", "Email", "Mobile", "College", "Qualification", "Status", "Email verified", "Joined"], rows.map((r) => [r.full_name, r.email, r.mobile, r.college, r.qualification, r.status, r.email_verified_at, r.created_at]));
    } else if (kind === "enrolments") {
      const rows = await db.query(
        `select u.full_name, u.email, c.title, e.source, e.status, e.starts_at, e.expires_at, e.created_at
         from enrolments e join users u on u.id = e.user_id join courses c on c.id = e.course_id order by e.created_at desc`,
      );
      csv = toCsv(["Student", "Email", "Course", "Source", "Status", "Starts", "Expires", "Created"], rows.map((r) => [r.full_name, r.email, r.title, r.source, r.status, r.starts_at, r.expires_at, r.created_at]));
    } else if (kind === "payments") {
      const params: unknown[] = [];
      const where = ["true"];
      if (q) { params.push(like(q)); where.push(`(u.full_name ilike $${params.length} escape '\\' or u.email ilike $${params.length} escape '\\' or o.gateway_payment_id ilike $${params.length} escape '\\' or o.receipt_no ilike $${params.length} escape '\\')`); }
      const status = sp(search, "status");
      const refund = sp(search, "refund");
      const course = sp(search, "course");
      if (status) { params.push(status); where.push(`o.status = $${params.length}`); }
      if (refund) { params.push(refund); where.push(`o.refund_status = $${params.length}`); }
      if (course) {
        if (isUuid(course)) { params.push(course); where.push(`o.course_id = $${params.length}`); }
        else where.push("false");
      }
      const rows = await db.query(
        `select u.full_name, u.email, o.course_title, o.amount_paise, o.status, o.gateway_payment_id, o.receipt_no, o.paid_at, o.created_at, o.refund_status
         from orders o join users u on u.id = o.user_id where ${where.join(" and ")} order by o.created_at desc`,
        params,
      );
      csv = toCsv(["Student", "Email", "Course", "Amount paise", "Status", "Transaction", "Receipt", "Paid at", "Created", "Refund"], rows.map((r) => [r.full_name, r.email, r.course_title, r.amount_paise, r.status, r.gateway_payment_id, r.receipt_no, r.paid_at, r.created_at, r.refund_status]));
    } else if (kind === "enquiries") {
      const params: unknown[] = [];
      const where = ["true"];
      if (q) { params.push(like(q)); where.push(`(name ilike $${params.length} escape '\\' or mobile ilike $${params.length} escape '\\')`); }
      const status = sp(search, "status");
      const kindF = sp(search, "kind");
      const course = sp(search, "course");
      const from = sp(search, "from");
      const to = sp(search, "to");
      if (status) { params.push(status); where.push(`status = $${params.length}`); }
      if (kindF) { params.push(kindF); where.push(`kind = $${params.length}`); }
      if (course) {
        if (isUuid(course)) { params.push(course); where.push(`course_id = $${params.length}`); }
        else where.push("false");
      }
      if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { params.push(from); where.push(`created_at >= $${params.length}::date`); }
      if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { params.push(to); where.push(`created_at < ($${params.length}::date + interval '1 day')`); }
      const rows = await db.query(`select ref_no, kind, name, mobile, email, course_interest, status, created_at from enquiries where ${where.join(" and ")} order by created_at desc`, params);
      csv = toCsv(["Ref", "Type", "Name", "Mobile", "Email", "Interest", "Status", "Received"], rows.map((r) => [r.ref_no, r.kind, r.name, r.mobile, r.email, r.course_interest, r.status, r.created_at]));
    } else {
      const ids = await managedCourseIds(user);
      const testId = sp(search, "test");
      const params: unknown[] = [];
      const where = ["a.submitted_at is not null"];
      if (testId) {
        if (isUuid(testId)) { params.push(testId); where.push(`a.test_id = $${params.length}`); }
        else where.push("false");
      }
      if (ids !== null) { params.push(ids); where.push(`t.course_id is not null and t.course_id = any($${params.length}::uuid[])`); }
      const rows = await db.query(
        `select u.full_name, u.email, t.title, a.score, a.max_score, a.correct_count, a.incorrect_count, a.unattempted_count, a.submitted_at
         from attempts a join users u on u.id = a.user_id join tests t on t.id = a.test_id
         where ${where.join(" and ")} order by a.submitted_at desc`,
        params,
      );
      csv = toCsv(["Student", "Email", "Test", "Score", "Max", "Correct", "Incorrect", "Unattempted", "Submitted"], rows.map((r) => [r.full_name, r.email, r.title, r.score, r.max_score, r.correct_count, r.incorrect_count, r.unattempted_count, r.submitted_at]));
    }

    await audit(user, "export.csv", kind, kind, { q }, "");
    return csvResponse(`${kind}.csv`, csv);
  } catch (err) {
    return errorPage(err);
  }
}
