import { PageHeader } from "@/components/ui";
import { CourseForm } from "@/components/admin/course-form";
import { requireStaff } from "@/lib/session";

export default async function NewCoursePage() {
  await requireStaff("courses");
  return (
    <>
      <PageHeader title="New course" description="Save as a draft first. Publish when the outline is ready, then confirm the price and syllabus to open enrolment." back={{ href: "/admin/courses", label: "Courses" }} />
      <CourseForm />
    </>
  );
}
