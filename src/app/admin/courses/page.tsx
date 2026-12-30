import Link from "next/link";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FilterBar, FilterField, FilterSelect, Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { managedCourseIds } from "@/lib/access";
import { money, rupees } from "@/lib/format";
import { enrolmentOpen } from "@/lib/payments";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";
import { andCourses, like, pageOf, pagesFor, qs, sp, type Search } from "@/lib/admin/query";

export default async function CoursesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireStaff("content");
  const search = await searchParams;
  const q = sp(search, "q");
  const status = sp(search, "status");
  const { page, size, offset } = pageOf(search);
  const ids = await managedCourseIds(user);
  const params: unknown[] = [];
  const where = [andCourses(ids, "c.id", params), "c.merged_into is null"];
  if (q) { params.push(like(q)); where.push(`(c.title ilike $${params.length} escape '\\' or c.slug ilike $${params.length} escape '\\' or c.subject ilike $${params.length} escape '\\')`); }
  if (status) { params.push(status); where.push(`c.status = $${params.length}`); }
  const clause = where.join(" and ");
  const total = (await db.one<{ n: number }>(`select count(*)::int as n from courses c where ${clause}`, params))?.n ?? 0;
  params.push(size, offset);
  const rows = await db.query<{
    id: string; title: string; slug: string; status: string; price_paise: number; price_confirmed: boolean; syllabus_verified: boolean; enrolments: number;
  }>(
    `select c.*, (select count(*) from enrolments e where e.course_id = c.id)::int as enrolments
     from courses c where ${clause} order by c.sort_order, c.title limit $${params.length - 1} offset $${params.length}`,
    params,
  );

  return (
    <>
      <PageHeader title="Courses" description="Search the catalogue, then open a course to edit details or content." actions={can(user.role, "courses") ? <Link href="/admin/courses/new" className="btn btn-primary">New course</Link> : undefined} />
      <FilterBar resetHref="/admin/courses">
        <FilterField label="Search" name="q" defaultValue={q} placeholder="Title, slug or subject" />
        <FilterSelect label="Status" name="status" defaultValue={status} options={[{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }]} />
      </FilterBar>
      {rows.length === 0 ? (
        <div className="card"><Empty title="No courses found">{q || status ? "Try a different search or status." : "Create a course to start building the catalogue."}</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Course</th><th>Status</th><th>Price</th><th>Enrolment</th><th>Students</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/admin/courses/${c.id}`} className="font-medium text-navy hover:text-teal-dark">{c.title}</Link><p className="text-xs text-muted">{c.slug}</p></td>
                  <td><Status value={c.status} /></td>
                  <td>{c.price_paise ? money(c.price_paise) : rupees(0)}{!c.price_confirmed && <span className="block text-xs text-amber-700">Unconfirmed</span>}</td>
                  <td>{enrolmentOpen(c) ? "Open" : "Closed"}</td>
                  <td>{c.enrolments}</td>
                  <td className="text-right whitespace-nowrap"><Link href={`/admin/courses/${c.id}/content`} className="link">Content</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/courses${qs(search, { page: p })}`} />
    </>
  );
}
