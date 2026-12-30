import Link from "next/link";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FilterBar, FilterField, FilterSelect, Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { ENQUIRY_KINDS, ENQUIRY_STATUSES } from "@/lib/enquiries";
import { dateTime, label } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { like, pageOf, pagesFor, qs, sp, type Search } from "@/lib/admin/query";

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff("enquiries");
  const search = await searchParams;
  const q = sp(search, "q");
  const status = sp(search, "status");
  const kind = sp(search, "kind");
  const course = sp(search, "course");
  const from = sp(search, "from");
  const to = sp(search, "to");
  const { page, size, offset } = pageOf(search);
  const params: unknown[] = [];
  const where = ["true"];
  if (q) { params.push(like(q)); where.push(`(e.name ilike $${params.length} escape '\\' or e.mobile ilike $${params.length} escape '\\')`); }
  if (status) { params.push(status); where.push(`e.status = $${params.length}`); }
  if (kind) { params.push(kind); where.push(`e.kind = $${params.length}`); }
  if (course) {
    if (isUuid(course)) { params.push(course); where.push(`e.course_id = $${params.length}`); }
    else where.push("false");
  }
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { params.push(from); where.push(`e.created_at >= $${params.length}::date`); }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { params.push(to); where.push(`e.created_at < ($${params.length}::date + interval '1 day')`); }
  const clause = where.join(" and ");
  const total = (await db.one<{ n: number }>(`select count(*)::int as n from enquiries e where ${clause}`, params))?.n ?? 0;
  params.push(size, offset);
  const rows = await db.query(
    `select e.*, c.title as course_title from enquiries e left join courses c on c.id = e.course_id
     where ${clause} order by e.created_at desc limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  const courses = await db.query<{ id: string; title: string }>("select id, title from courses order by title");

  return (
    <>
      <PageHeader title="Enquiries" description="Search by name or mobile, then filter by course, status, type or date." actions={<a href={`/api/admin/export/enquiries${qs(search)}`} className="btn btn-outline">Export CSV</a>} />
      <FilterBar resetHref="/admin/enquiries">
        <FilterField label="Search" name="q" defaultValue={q} placeholder="Name or mobile" />
        <FilterSelect label="Status" name="status" defaultValue={status} options={ENQUIRY_STATUSES.map((s) => ({ value: s, label: label(s) }))} />
        <FilterSelect label="Type" name="kind" defaultValue={kind} options={ENQUIRY_KINDS.map((s) => ({ value: s, label: label(s) }))} />
        <FilterSelect label="Course" name="course" defaultValue={course} options={courses.map((c) => ({ value: c.id, label: c.title }))} />
        <FilterField label="From" name="from" type="date" defaultValue={from} />
        <FilterField label="To" name="to" type="date" defaultValue={to} />
      </FilterBar>
      {rows.length === 0 ? (
        <div className="card"><Empty title="No enquiries found">{q || status || kind || course || from || to ? "Try different filters." : "Submitted enquiries will appear here."}</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Ref</th><th>Name</th><th>Mobile</th><th>Course</th><th>Type</th><th>Status</th><th>Received</th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td><Link href={`/admin/enquiries/${e.id}`} className="link">{e.ref_no}</Link></td>
                  <td>{e.name}</td>
                  <td>{e.mobile}</td>
                  <td>{e.course_title || e.course_interest || "—"}</td>
                  <td>{label(e.kind)}</td>
                  <td><Status value={e.status} /></td>
                  <td>{dateTime(e.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/enquiries${qs(search, { page: p })}`} />
    </>
  );
}
