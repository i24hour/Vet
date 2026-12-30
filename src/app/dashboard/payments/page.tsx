import Link from "next/link";
import { myOrders } from "@/components/student/data";
import { Empty, PageHeader, Status } from "@/components/ui";
import { date, money } from "@/lib/format";
import { requireUser } from "@/lib/session";

export default async function PaymentsPage() {
  const user = await requireUser("/dashboard/payments");
  const rows = await myOrders(user.id);

  return (
    <div>
      <PageHeader title="Payments" description="Orders, receipts and refund status for your enrolments." />
      {rows.length ? (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Course</th><th>Amount</th><th>Status</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td className="font-medium text-navy">{o.course_title}</td>
                  <td>{money(o.amount_paise)}</td>
                  <td><Status value={o.status} /></td>
                  <td>{date(o.paid_at ?? o.created_at)}</td>
                  <td><Link href={`/dashboard/payments/${o.id}`} className="link text-sm">Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card"><Empty title="No payments yet" action={<Link href="/courses" className="btn btn-primary">Browse courses</Link>}>Orders appear here after you start checkout.</Empty></div>
      )}
    </div>
  );
}
