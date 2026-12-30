import Link from "next/link";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FilterBar, FilterField, Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { like, pageOf, pagesFor, qs, sp, type Search } from "@/lib/admin/query";

export default async function StudentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff("students");
  const search = await searchParams;
  const q = sp(search, "q");
  const { page, size, offset } = pageOf(search);
  const params: unknown[] = [];
  let where = "role = 'student'";
  if (q) {
    params.push(like(q));
    where += ` and (full_name ilike $1 escape '\\' or email ilike $1 escape '\\' or mobile ilike $1 escape '\\')`;
  }
  const total = (await db.one<{ n: number }>(`select count(*)::int as n from users where ${where}`, params))?.n ?? 0;
  params.push(size, offset);
  const rows = await db.query(
    `select id, full_name, email, mobile, status, email_verified_at, created_at,
       (select count(*) from enrolments e where e.user_id = users.id and e.status = 'active')::int as enrolments
     from users where ${where} order by created_at desc limit $${params.length - 1} offset $${params.length}`,
    params,
  );

  return (
    <>
      <PageHeader title="Students" description="Search by name, email or mobile." actions={<a href={`/api/admin/export/students${qs(search)}`} className="btn btn-outline">Export CSV</a>} />
      <FilterBar resetHref="/admin/students">
        <FilterField label="Search" name="q" defaultValue={q} placeholder="Name, email or mobile" />
      </FilterBar>
      {rows.length === 0 ? (
        <div className="card"><Empty title="No students found">{q ? "No student matches that search." : "Registered students will appear here."}</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Student</th><th>Mobile</th><th>Status</th><th>Enrolments</th><th>Joined</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><Link href={`/admin/students/${s.id}`} className="font-medium text-navy hover:text-teal-dark">{s.full_name}</Link><p className="text-xs text-muted">{s.email}{s.email_verified_at ? "" : " · unverified"}</p></td>
                  <td>{s.mobile || "—"}</td>
                  <td><Status value={s.status} /></td>
                  <td>{s.enrolments}</td>
                  <td>{date(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/students${qs(search, { page: p })}`} />
    </>
  );
}
