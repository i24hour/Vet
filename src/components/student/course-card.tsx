import Link from "next/link";
import { Badge, Progress } from "@/components/ui";
import { date, validity } from "@/lib/format";
import type { EnrolledCourse } from "@/lib/learning";

export function CourseCard({ course }: { course: EnrolledCourse }) {
  const expired = !course.active;
  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <img src={course.thumbnail_url} alt={course.thumbnail_alt || course.title} className="h-28 w-full rounded-lg object-cover sm:h-20 sm:w-32" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{course.title}</h3>
            {expired ? <Badge tone="red">{course.enrolment_status === "revoked" ? "Revoked" : "Expired"}</Badge> : <Badge tone="green">Active</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted">
            {validity(course.validity_days)}
            {course.expires_at ? ` · Valid until ${date(course.expires_at)}` : ""}
            {` · ${course.completed_lessons}/${course.total_lessons} lessons`}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={course.progress} className="flex-1" />
            <span className="text-sm font-medium text-navy">{course.progress}%</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {course.active ? (
            <Link href={`/learn/${course.slug}`} className="btn btn-primary btn-sm">Continue Learning</Link>
          ) : (
            <Link href={`/courses/${course.slug}`} className="btn btn-outline btn-sm">View course</Link>
          )}
          {course.certificate_no && <Link href={`/certificates/${course.certificate_no}`} className="btn btn-quiet btn-sm">Certificate</Link>}
        </div>
      </div>
    </article>
  );
}
