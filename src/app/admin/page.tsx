import Link from "next/link";
import { BookOpen, CreditCard, GraduationCap, MessageSquare, Radio, Users, ClipboardList, IndianRupee, CheckCircle2, Circle } from "lucide-react";
import { Alert, Empty, PageHeader, Stat, Status } from "@/components/ui";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { managedCourseIds } from "@/lib/access";
import { dateTime, money } from "@/lib/format";
import { can } from "@/lib/rbac";
import { requireStaff } from "@/lib/session";
import { adminMetrics, facultyCourses, setupChecklist } from "@/lib/admin/metrics";
import { sp, type Search } from "@/lib/admin/query";

export default async function AdminHome({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireStaff();
  const search = await searchParams;
  const denied = sp(search, "denied") === "1";

  if (user.role === "faculty") {
    const ids = (await managedCourseIds(user)) ?? [];
    const courses = await facultyCourses(ids);
    return (
      <>
        <PageHeader title="Your courses" description="You can manage content, tests and live classes for the courses assigned to you." />
        {denied && <div className="mb-5"><Alert tone="warn">You do not have permission to open that page.</Alert></div>}
        {courses.length === 0 ? (
          <div className="card"><Empty title="No courses assigned">Ask an administrator to assign you to a course.</Empty></div>
        ) : (
          <TableCard>
            <table className="table">
              <thead><tr><th>Course</th><th>Status</th><th>Enrolments</th><th>Modules</th><th></th></tr></thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td className="font-medium text-navy">{c.title}</td>
                    <td><Status value={c.status} /></td>
                    <td>{c.enrolments}</td>
                    <td>{c.modules}</td>
                    <td className="text-right"><Link href={`/admin/courses/${c.id}/content`} className="link">Manage content</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
      </>
    );
  }

  const [m, check, recentPay, recentEnq] = await Promise.all([
    adminMetrics(),
    setupChecklist(),
    can(user.role, "payments") ? db.query("select o.id, o.course_title, o.amount_paise, o.status, o.created_at, u.full_name from orders o join users u on u.id = o.user_id order by o.created_at desc limit 8") : Promise.resolve([]),
    can(user.role, "enquiries") ? db.query("select id, ref_no, name, course_interest, status, created_at from enquiries order by created_at desc limit 8") : Promise.resolve([]),
  ]);

  const items = [
    { ok: check.unconfirmedPrices === 0, label: check.unconfirmedPrices ? `${check.unconfirmedPrices} course price${check.unconfirmedPrices === 1 ? "" : "s"} still unconfirmed` : "All course prices confirmed", href: "/admin/courses" },
    { ok: check.unverifiedSyllabi === 0, label: check.unverifiedSyllabi ? `${check.unverifiedSyllabi} syllab${check.unverifiedSyllabi === 1 ? "us" : "i"} not verified` : "All syllabi verified", href: "/admin/courses" },
    { ok: !check.missingContact, label: check.missingContact ? "Contact email or phone is missing" : "Contact details are set", href: "/admin/settings" },
    { ok: check.missingIntegrations.length === 0, label: check.missingIntegrations.length ? `Integrations not configured: ${check.missingIntegrations.join(", ")}` : "Integrations are configured", href: "/admin/settings" },
    { ok: check.pendingRefunds === 0, label: check.pendingRefunds ? `${check.pendingRefunds} refund${check.pendingRefunds === 1 ? "" : "s"} waiting` : "No pending refunds", href: "/admin/payments?refund=requested" },
  ];

  return (
    <>
      <PageHeader title="Overview" description="Live figures from the academy database." />
      {denied && <div className="mb-5"><Alert tone="warn">You do not have permission to open that page.</Alert></div>}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Students" value={m.students} icon={Users} href="/admin/students" />
        <Stat label="Active enrolments" value={m.enrolments} icon={GraduationCap} href="/admin/students" />
        <Stat label="Revenue this month" value={money(m.revenueMonth)} hint={`Total ${money(m.revenueTotal)}`} icon={IndianRupee} href="/admin/payments" />
        <Stat label="New enquiries" value={m.enquiries} icon={MessageSquare} href="/admin/enquiries?status=new" />
        <Stat label="Successful payments" value={m.successful} hint={`${m.pending} pending · ${m.failed} failed`} icon={CreditCard} href="/admin/payments" />
        <Stat label="Published courses" value={m.courses} icon={BookOpen} href="/admin/courses?status=published" />
        <Stat label="Upcoming live classes" value={m.live} icon={Radio} href="/admin/live" />
        <Stat label="Tests taken" value={m.tests} icon={ClipboardList} href="/admin/tests" />
      </div>

      <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="panel">
          <h2 className="panel-title">Setup checklist</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((i) => (
              <li key={i.label} className="flex items-start justify-between gap-3">
                <span className={`flex items-start gap-2.5 ${i.ok ? "text-muted" : "text-navy"}`}>{i.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Done" /> : <Circle className="mt-0.5 size-4 shrink-0 text-gold" aria-label="To do" />}{i.label}</span>
                {!i.ok && can(user.role, i.href.includes("settings") ? "settings" : i.href.includes("payments") ? "payments" : "courses") && <Link href={i.href} className="link shrink-0">Open</Link>}
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <div className="flex items-center justify-between px-5 py-4"><h2 className="panel-title">Recent payments</h2>{can(user.role, "payments") && <Link href="/admin/payments" className="link text-sm">View all</Link>}</div>
          {recentPay.length === 0 ? <Empty title="No payments yet">Successful, pending and failed orders will appear here.</Empty> : (
            <div className="table-wrap"><table className="table"><thead><tr><th>Student</th><th>Course</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>{recentPay.map((p) => (
                <tr key={p.id}><td><Link href={`/admin/payments/${p.id}`} className="link">{p.full_name}</Link></td><td>{p.course_title}</td><td>{money(p.amount_paise)}</td><td><Status value={p.status} /></td></tr>
              ))}</tbody></table></div>
          )}
        </section>
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 py-4"><h2 className="panel-title">Recent enquiries</h2>{can(user.role, "enquiries") && <Link href="/admin/enquiries" className="link text-sm">View all</Link>}</div>
          {recentEnq.length === 0 ? <Empty title="No enquiries yet">New course and support enquiries will appear here.</Empty> : (
            <div className="table-wrap"><table className="table"><thead><tr><th>Ref</th><th>Name</th><th>Interest</th><th>Status</th><th>Received</th></tr></thead>
              <tbody>{recentEnq.map((e) => (
                <tr key={e.id}><td><Link href={`/admin/enquiries/${e.id}`} className="link">{e.ref_no}</Link></td><td>{e.name}</td><td>{e.course_interest || "—"}</td><td><Status value={e.status} /></td><td>{dateTime(e.created_at)}</td></tr>
              ))}</tbody></table></div>
          )}
        </section>
      </div>
    </>
  );
}
