import Link from "next/link";
import { CourseCard } from "@/components/student/course-card";
import { purchasedOrders } from "@/components/student/data";
import { Empty, PageHeader, Status } from "@/components/ui";
import { date, money } from "@/lib/format";
import { myCourses } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function CoursesPage() {
  const user = await requireUser("/dashboard/courses");
  const [courses, purchased] = await Promise.all([myCourses(user.id), purchasedOrders(user.id)]);
  const active = courses.filter((c) => c.active);
  const inactive = courses.filter((c) => !c.active);

  return (
    <div className="space-y-10">
      <PageHeader title="My courses" description="Active enrolments, expired or revoked access, and courses you have purchased." actions={<Link href="/courses" className="btn btn-outline">Browse courses</Link>} />

      <section>
        <h2 className="mb-4 text-xl font-semibold">Active</h2>
        {active.length ? <div className="space-y-4">{active.map((c) => <CourseCard key={c.enrolment_id} course={c} />)}</div> : (
          <div className="card"><Empty title="No active courses" action={<Link href="/courses" className="btn btn-primary">Browse courses</Link>}>Enrol in a course to start learning.</Empty></div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Expired or revoked</h2>
        {inactive.length ? <div className="space-y-4">{inactive.map((c) => <CourseCard key={c.enrolment_id} course={c} />)}</div> : (
          <div className="card"><Empty title="No expired or revoked courses">Courses whose access has ended will be listed here.</Empty></div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Purchased</h2>
        {purchased.length ? (
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Course</th><th>Amount</th><th>Status</th><th>Date</th><th></th></tr></thead>
              <tbody>
                {purchased.map((o) => (
                  <tr key={o.id}>
                    <td className="font-medium text-navy">{o.course_title}</td>
                    <td>{money(o.amount_paise)}</td>
                    <td><Status value={o.status} /></td>
                    <td>{date(o.paid_at ?? o.created_at)}</td>
                    <td><Link href={`/dashboard/payments/${o.id}`} className="link text-sm">View payment</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card"><Empty title="No purchases yet">Successful and refunded orders will appear here.</Empty></div>
        )}
      </section>
    </div>
  );
}
