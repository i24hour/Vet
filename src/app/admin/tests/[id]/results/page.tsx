import { notFound, redirect } from "next/navigation";
import { Empty, PageHeader } from "@/components/ui";
import { Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { canManageCourse, isUuid } from "@/lib/access";
import { dateTime } from "@/lib/format";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";
import { pageOf, pagesFor, qs, type Search } from "@/lib/admin/query";

export default async function TestResultsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const user = await requireStaff("content");
  const { id } = await params;
  const search = await searchParams;
  if (!isUuid(id)) notFound();
  const test = await db.one("select * from tests where id = $1", [id]);
  if (!test) notFound();
  if (test.course_id == null) {
    if (!can(user.role, "courses")) redirect("/admin?denied=1");
  } else if (!(await canManageCourse(user, test.course_id))) redirect("/admin?denied=1");

  const { page, size, offset } = pageOf(search);
  const total = (await db.one<{ n: number }>("select count(*)::int as n from attempts where test_id = $1 and submitted_at is not null", [id]))?.n ?? 0;
  const rows = await db.query(
    `select a.*, u.full_name, u.email from attempts a join users u on u.id = a.user_id
     where a.test_id = $1 and a.submitted_at is not null order by a.submitted_at desc limit $2 offset $3`,
    [id, size, offset],
  );

  return (
    <>
      <PageHeader title={`${test.title} · Results`} back={{ href: `/admin/tests/${id}`, label: "Test" }} actions={<a href={`/api/admin/export/results?test=${id}`} className="btn btn-outline">Export CSV</a>} />
      {rows.length === 0 ? (
        <div className="card"><Empty title="No submitted attempts">Results appear after students submit this test.</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Student</th><th>Score</th><th>Correct</th><th>Incorrect</th><th>Unattempted</th><th>Submitted</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.full_name}<p className="text-xs text-muted">{a.email}</p></td>
                  <td>{a.score}/{a.max_score}</td>
                  <td>{a.correct_count}</td>
                  <td>{a.incorrect_count}</td>
                  <td>{a.unattempted_count}</td>
                  <td>{dateTime(a.submitted_at)}{a.auto_submitted ? " · auto" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/tests/${id}/results${qs(search, { page: p })}`} />
    </>
  );
}
