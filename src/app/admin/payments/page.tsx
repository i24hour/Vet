import Link from "next/link";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FilterBar, FilterField, FilterSelect, Pager, TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { dateTime, money } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { like, pageOf, pagesFor, qs, sp, type Search } from "@/lib/admin/query";

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireStaff("payments");
  const search = await searchParams;
  const q = sp(search, "q");
  const status = sp(search, "status");
  const refund = sp(search, "refund");
  const course = sp(search, "course");
  const { page, size, offset } = pageOf(search);
  const params: unknown[] = [];
  const where = ["true"];
  if (q) { params.push(like(q)); where.push(`(u.full_name ilike $${params.length} escape '\\' or u.email ilike $${params.length} escape '\\' or o.gateway_payment_id ilike $${params.length} escape '\\' or o.receipt_no ilike $${params.length} escape '\\')`); }
  if (status) { params.push(status); where.push(`o.status = $${params.length}`); }
  if (refund) { params.push(refund); where.push(`o.refund_status = $${params.length}`); }
  if (course) {
    if (isUuid(course)) { params.push(course); where.push(`o.course_id = $${params.length}`); }
    else where.push("false");
  }
  const clause = where.join(" and ");
  const total = (await db.one<{ n: number }>(`select count(*)::int as n from orders o join users u on u.id = o.user_id where ${clause}`, params))?.n ?? 0;
  params.push(size, offset);
  const rows = await db.query(
    `select o.*, u.full_name, u.email, e.status as enrolment_status
     from orders o join users u on u.id = o.user_id
     left join enrolments e on e.order_id = o.id
     where ${clause} order by o.created_at desc limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  const courses = await db.query<{ id: string; title: string }>("select id, title from courses order by title");

  return (
    <>
      <PageHeader title="Payments" description="Orders, gateway references and enrolment outcome." actions={<a href={`/api/admin/export/payments${qs(search)}`} className="btn btn-outline">Export CSV</a>} />
      <FilterBar resetHref="/admin/payments">
        <FilterField label="Search" name="q" defaultValue={q} placeholder="Student, email, receipt or transaction" />
        <FilterSelect label="Payment status" name="status" defaultValue={status} options={["pending", "successful", "failed", "cancelled", "refunded"].map((s) => ({ value: s, label: s }))} />
        <FilterSelect label="Refund" name="refund" defaultValue={refund} options={["none", "requested", "processing", "processed", "rejected"].map((s) => ({ value: s, label: s }))} />
        <FilterSelect label="Course" name="course" defaultValue={course} options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      </FilterBar>
      {rows.length === 0 ? (
        <div className="card"><Empty title="No payments found">{q || status || refund || course ? "Try different filters." : "Checkout orders will appear here."}</Empty></div>
      ) : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Student</th><th>Course</th><th>Amount</th><th>Transaction</th><th>Date</th><th>Payment</th><th>Enrolment</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/payments/${o.id}`} className="font-medium text-navy hover:text-teal-dark">{o.full_name}</Link><p className="text-xs text-muted">{o.email}</p></td>
                  <td>{o.course_title}</td>
                  <td>{money(o.amount_paise)}</td>
                  <td className="font-mono text-xs">{o.gateway_payment_id || "—"}</td>
                  <td>{dateTime(o.paid_at || o.created_at)}</td>
                  <td><Status value={o.status} /></td>
                  <td>{o.enrolment_status ? <Status value={o.enrolment_status} /> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      <Pager page={page} pages={pagesFor(total, size)} href={(p) => `/admin/payments${qs(search, { page: p })}`} />
    </>
  );
}
