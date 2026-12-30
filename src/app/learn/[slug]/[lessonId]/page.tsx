import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/form";
import { Markdown } from "@/components/markdown";
import { courseLesson, followCourseSlug, lessonProgress, lessonQuiz, lessonResources } from "@/components/student/data";
import { LmsOutline } from "@/components/student/lms-outline";
import { VideoPlayer } from "@/components/student/video-player";
import { Alert, Badge, Empty, PageHeader } from "@/components/ui";
import { canAccessLesson, canManageCourse, hasEnrolment, isUuid, lessonCourse } from "@/lib/access";
import { label } from "@/lib/format";
import { flatLessons, outline } from "@/lib/learning";
import { currentUser } from "@/lib/session";
import { videoSource } from "@/lib/storage";

export default async function LessonPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const user = await currentUser();
  const course = await followCourseSlug(slug);
  if (!course) notFound();
  if (course.slug !== slug) redirect(`/learn/${course.slug}/${lessonId}`);

  const access = isUuid(lessonId) ? await lessonCourse(lessonId) : null;
  if (!access || access.course_id !== course.id) notFound();

  const allowed = await canAccessLesson(user, access);
  if (!allowed && !user) redirect(`/login?next=${encodeURIComponent(`/learn/${slug}/${lessonId}`)}`);

  const staff = user ? await canManageCourse(user, course.id) : false;
  const enrolled = user ? await hasEnrolment(user.id, course.id) : false;
  if (course.status !== "published" && !staff && !enrolled) notFound();
  const modules = await outline(course.id, { userId: user?.id, includeDrafts: staff });
  const outlineNav = modules.map((m) => ({
    ...m,
    chapters: m.chapters.map((ch) => ({
      ...ch,
      lessons: ch.lessons.map((l) => ({ ...l, summary: "" })),
    })),
  }));
  const lessons = flatLessons(modules);
  const listed = lessons.find((l) => l.id === lessonId);
  if (!listed && !staff) notFound();
  const lesson = allowed ? await courseLesson(lessonId) : null;
  if (allowed && !lesson) notFound();
  const title = lesson?.title ?? listed?.title ?? "Lesson";
  const lockedIds = staff || enrolled ? [] : lessons.filter((l) => !(l.is_preview && course.status === "published")).map((l) => l.id);
  const index = lessons.findIndex((l) => l.id === lessonId);
  const prev = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title={title} description={course.title} back={{ href: enrolled || staff ? "/dashboard/courses" : `/courses/${course.slug}`, label: enrolled || staff ? "My courses" : "Course details" }} />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <LmsOutline slug={course.slug} modules={outlineNav} currentId={lessonId} lockedIds={lockedIds} showPreview={!enrolled} />
        <div className="min-w-0 space-y-6">
          {!allowed || !lesson ? (
            <div className="card">
              <Empty title="This lesson is locked" action={<Link href={user ? `/checkout/${course.slug}` : `/login?next=${encodeURIComponent(`/learn/${slug}/${lessonId}`)}`} className="btn btn-primary">{user ? "Enrol to unlock" : "Log in to continue"}</Link>}>
                Enrol in {course.title} to watch this lesson, save progress and download the study material.
              </Empty>
            </div>
          ) : (
            <LessonBody lesson={lesson} userEmail={user?.email ?? null} userId={user?.id ?? null} enrolled={enrolled || staff} />
          )}
          <div className="flex flex-wrap justify-between gap-3">
            {prev ? <Link href={`/learn/${course.slug}/${prev.id}`} className="btn btn-quiet">Previous</Link> : <span />}
            {next ? <Link href={`/learn/${course.slug}/${next.id}`} className="btn btn-outline">Next lesson</Link> : enrolled ? <Link href="/dashboard/courses" className="btn btn-outline">Back to courses</Link> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

async function LessonBody({
  lesson, userEmail, userId, enrolled,
}: {
  lesson: NonNullable<Awaited<ReturnType<typeof courseLesson>>>;
  userEmail: string | null;
  userId: string | null;
  enrolled: boolean;
}) {
  const [source, progress, quiz, resources] = await Promise.all([
    videoSource(lesson, userId),
    userId ? lessonProgress(userId, lesson.id) : Promise.resolve(null),
    lessonQuiz(lesson.id),
    lessonResources(lesson.id, lesson.course_id, enrolled),
  ]);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {lesson.is_preview && <Badge tone="gold">Free preview</Badge>}
        {progress?.completed_at && <Badge tone="green">Completed</Badge>}
        {lesson.duration_minutes > 0 && <Badge>{lesson.duration_minutes} min</Badge>}
      </div>
      {lesson.summary && <p className="text-muted">{lesson.summary}</p>}
      {source ? (
        <VideoPlayer source={source} lessonId={lesson.id} startAt={progress?.position_seconds ?? 0} email={userEmail} canSave={!!userId && enrolled} />
      ) : lesson.video_provider !== "none" ? (
        <Alert tone="warn">The video for this lesson is not available right now.</Alert>
      ) : null}
      {lesson.body && <article className="panel"><Markdown text={lesson.body} /></article>}
      {lesson.practice && (
        <section className="panel">
          <h2 className="panel-title">Practice questions</h2>
          <div className="mt-4"><Markdown text={lesson.practice} /></div>
        </section>
      )}
      {resources.length > 0 && (
        <section className="panel">
          <h2 className="panel-title">Resources</h2>
          <ul className="mt-4 divide-y divide-line">
            {resources.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>{r.title} <span className="text-xs text-muted">{label(r.kind)}</span></span>
                <span className="text-sm">
                  <a href={`/api/resources/${r.id}`} className="link" target="_blank" rel="noopener noreferrer">Open</a>
                  {r.downloadable && <> · <a href={`/api/resources/${r.id}?download=1`} className="link">Download</a></>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {quiz && enrolled && (
        <section className="panel flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="panel-title">Lesson quiz</h2>
            <p className="mt-1 text-sm text-muted">{quiz.title} · {quiz.duration_minutes} minutes</p>
          </div>
          <Link href={`/dashboard/tests/${quiz.id}`} className="btn btn-outline">Open quiz</Link>
        </section>
      )}
      {enrolled && (
        <ActionButton action="lesson.progress" data={{ lessonId: lesson.id, completed: !progress?.completed_at }} className={progress?.completed_at ? "btn btn-quiet" : "btn btn-primary"}>
          {progress?.completed_at ? "Mark as incomplete" : "Mark complete"}
        </ActionButton>
      )}
    </>
  );
}
