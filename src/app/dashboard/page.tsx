import Link from "next/link";
import { BookOpen, CheckCircle2, ClipboardList, TrendingUp } from "lucide-react";
import { CourseCard } from "@/components/student/course-card";
import { LiveJoin } from "@/components/student/live-join";
import { VerifyBanner } from "@/components/student/verify-banner";
import { Alert, Badge, Empty, PageHeader, Progress, Stat } from "@/components/ui";
import { devMailbox, integrations } from "@/lib/config";
import { availableTests } from "@/lib/exams";
import { date, dateTime, label } from "@/lib/format";
import { myAnnouncements, myCourses, myLiveClasses, performance } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ verified?: string }> }) {
  const user = await requireUser("/dashboard");
  const { verified } = await searchParams;
  const [courses, announcements, live, tests, stats] = await Promise.all([
    myCourses(user.id),
    myAnnouncements(user.id) as Promise<{ id: string; title: string; body: string; important: boolean; course_title: string | null; created_at: Date }[]>,
    myLiveClasses(user.id, false),
    availableTests(user.id),
    performance(user.id),
  ]);
  const active = courses.filter((c) => c.active);
  const resume = active.find((c) => c.last_lesson_id) ?? active[0];
  const openTests = tests.filter((t) => !t.available_until || +new Date(t.available_until) > Date.now()).slice(0, 4);

  return (
    <div className="space-y-8">
      <PageHeader title={`Welcome, ${user.full_name.split(" ")[0]}`} description="Your courses, classes, tests and progress in one place." />

      {verified === "1" && <Alert tone="success">Your email address is verified. Thank you.</Alert>}
      {!user.email_verified_at && (integrations.email() || devMailbox()) && <VerifyBanner />}

      {!!announcements.length && (
        <section className="space-y-3">
          {announcements.slice(0, 4).map((a) => (
            <article key={a.id} className={`panel ${a.important ? "border-gold/50 bg-gold-soft/40" : ""}`}>
              <div className="flex flex-wrap items-center gap-2">
                {a.important && <Badge tone="gold">Important</Badge>}
                {a.course_title && <Badge tone="teal">{a.course_title}</Badge>}
                <h2 className="text-base font-semibold">{a.title}</h2>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{a.body}</p>
            </article>
          ))}
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Active courses" value={active.length} icon={BookOpen} href="/dashboard/courses" />
        <Stat label="Lessons completed" value={active.reduce((n, c) => n + c.completed_lessons, 0)} icon={CheckCircle2} href="/dashboard/courses" />
        <Stat label="Tests attempted" value={stats.attempts.length} icon={ClipboardList} href="/dashboard/tests" />
        <Stat label="Average score" value={stats.attempts.length ? `${stats.average}%` : "—"} hint={stats.attempts.length ? `Best ${stats.best}%` : "No submitted tests yet"} icon={TrendingUp} href="/dashboard/performance" />
      </section>

      {resume && (
        <section className="panel flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">Continue learning</p>
            <h2 className="mt-2 text-xl font-semibold">{resume.title}</h2>
            <p className="mt-1 text-sm text-muted">{resume.progress}% complete · {resume.completed_lessons} of {resume.total_lessons} lessons</p>
            <Progress value={resume.progress} className="mt-3 max-w-md" />
          </div>
          <Link href={`/learn/${resume.slug}`} className="btn btn-primary">Continue Learning</Link>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-xl font-semibold">My courses</h2>
          <Link href="/dashboard/courses" className="link text-sm">View all</Link>
        </div>
        {active.length ? (
          <div className="space-y-4">{active.slice(0, 4).map((c) => <CourseCard key={c.enrolment_id} course={c} />)}</div>
        ) : (
          <div className="card"><Empty title="No active courses yet" action={<Link href="/courses" className="btn btn-primary">Browse courses</Link>}>When you enrol, your courses and progress will appear here.</Empty></div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="panel-title">Upcoming live classes</h2><Link href="/dashboard/live" className="link text-sm">All classes</Link></div>
          {live.length ? (
            <ul className="divide-y divide-line">
              {live.slice(0, 4).map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-navy">{c.title}</p>
                    <p className="text-sm text-muted">{c.course_title} · {dateTime(c.starts_at)}</p>
                  </div>
                  <LiveJoin id={c.id} startsAt={c.starts_at} durationMinutes={c.duration_minutes} status={c.status} hasLink={c.has_link} />
                </li>
              ))}
            </ul>
          ) : <Empty title="No upcoming live classes">Scheduled classes for your courses will appear here.</Empty>}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="panel-title">Available tests</h2><Link href="/dashboard/tests" className="link text-sm">All tests</Link></div>
          {openTests.length ? (
            <ul className="divide-y divide-line">
              {openTests.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-navy">{t.title}</p>
                    <p className="text-sm text-muted">{label(t.kind)} · {t.duration_minutes} min · {t.question_count} questions</p>
                  </div>
                  <Link href={`/dashboard/tests/${t.id}`} className="btn btn-outline btn-sm">{t.open_attempt ? "Resume" : "Open"}</Link>
                </li>
              ))}
            </ul>
          ) : <Empty title="No tests available">Published tests for your courses will appear here.</Empty>}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="panel-title">Recent results</h2><Link href="/dashboard/performance" className="link text-sm">Performance</Link></div>
          {stats.attempts.length ? (
            <ul className="divide-y divide-line">
              {stats.attempts.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <Link href={`/exam/${a.id}`} className="font-medium text-navy hover:underline">{a.title}</Link>
                    <p className="text-sm text-muted">{date(a.submitted_at)}</p>
                  </div>
                  <span className="font-semibold text-navy">{a.pct}%</span>
                </li>
              ))}
            </ul>
          ) : <Empty title="No results yet">Submit a test to see your scores here.</Empty>}
        </section>

        <section className="card p-5">
          <h2 className="panel-title">Performance snapshot</h2>
          {stats.attempts.length ? (
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-mist p-3"><dt className="text-xs text-muted">Average</dt><dd className="mt-1 font-serif text-2xl text-navy">{stats.average}%</dd></div>
              <div className="rounded-lg bg-mist p-3"><dt className="text-xs text-muted">Best</dt><dd className="mt-1 font-serif text-2xl text-navy">{stats.best}%</dd></div>
              <div className="rounded-lg bg-mist p-3"><dt className="text-xs text-muted">Accuracy</dt><dd className="mt-1 font-serif text-2xl text-navy">{stats.accuracy}%</dd></div>
            </dl>
          ) : <Empty title="No performance data yet">Your averages will appear after the first submitted test.</Empty>}
        </section>
      </div>

      <section className="panel">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="panel-title">Profile summary</h2>
            <p className="mt-2 text-sm text-muted">{user.email} · {user.mobile || "No mobile number"}</p>
            <p className="text-sm text-muted">{user.college || "College not added"}{user.qualification ? ` · ${user.qualification}` : ""}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone={user.email_verified_at ? "green" : "amber"}>{user.email_verified_at ? "Email verified" : "Email not verified"}</Badge>
            </div>
          </div>
          <Link href="/dashboard/profile" className="btn btn-outline">Edit profile</Link>
        </div>
      </section>
    </div>
  );
}
