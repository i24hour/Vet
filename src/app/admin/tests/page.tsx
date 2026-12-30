import Link from "next/link";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FilterBar, FilterField, FilterSelect, Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { managedCourseIds } from "@/lib/access";
import { label } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { andManagedTests, like, pageOf, pagesFor, qs, sp, type Search } from "@/lib/admin/query";

export default async function TestsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireStaff("content");
  const search = await searchParams;
  const q = sp(search, "q");
  const published = sp(search, "published");
  const { page, size, offset } = pageOf(search);
  const ids = await managedCourseIds(user);
  const params: unknown[] = [];
  const where = [andManagedTests(ids, params)];
  if (q) { params.push(like(q)); where.push(`t.title ilike $${params.length} escape '\\'`); }
  if (published === "yes") where.push("t.published");
  if (published === "no") where.push("not t.published");
  const clause = where.join(" and ");
  const total = (await db.one<{ n: number }>(`select count(*)::int as n from tests t where ${clause}`, params))?.n ?? 0;
  params.push(size, offset);
  const rows = await db.query(
    `select t.*, c.title as course_title, (select count(*) from questions q where q.test_id = t.id)::int as questions
     from tests t left join courses c on c.id = t.course_id where ${clause}
     order by t.created_at desc limit $${params.length - 1} offset $${params.length}`,
    params,
  );

  return (
    <>
      <PageHeader title="Tests" description="Create topic tests, mocks and lesson quizzes." actions={<Link href="/admin/tests/new" className="btn btn-primary">New test</Link>} />
      <FilterBar resetHref="/admin/tests">
        <FilterField label="Search" name="q" defaultValue={q} placeholder="Title" />
        <FilterSelect label="Published" name="published" defaultValue={published} options={[{ value: "yes", label: "Published" }, { value: "no", label: "Draft" }]} />
      </FilterBar>
      {rows.length === 0 ? (
        <div className="card"><Empty title="No tests found">{q || published ? "Try different filters." : "Create a test and add questions."}</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Test</th><th>Course</th><th>Kind</th><th>Questions</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/admin/tests/${t.id}`} className="font-medium text-navy hover:text-teal-dark">{t.title}</Link></td>
                  <td>{t.course_title || "Academy-wide"}</td>
                  <td>{label(t.kind)}</td>
                  <td>{t.questions}</td>
                  <td><Status value={t.published ? "published" : "draft"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/tests${qs(search, { page: p })}`} />
    </>
  );
}
