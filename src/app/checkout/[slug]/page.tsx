import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckoutForm } from "@/components/student/checkout-form";
import { followCourseSlug } from "@/components/student/data";
import { VerifyBanner } from "@/components/student/verify-banner";
import { Alert, PageHeader } from "@/components/ui";
import { canManageCourse, hasEnrolment } from "@/lib/access";
import { mustVerifyEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { enrolmentOpen } from "@/lib/payments";
import { gatewayReady } from "@/lib/razorpay";
import { requireUser } from "@/lib/session";

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/checkout/${slug}`);
  const course = await followCourseSlug(slug);
  if (!course) notFound();
  if (course.slug !== slug) redirect(`/checkout/${course.slug}`);

  const enrolled = await hasEnrolment(user.id, course.id);
  const staff = await canManageCourse(user, course.id);
  if (course.status !== "published" && !enrolled && !staff) {
    const prior = await db.one("select 1 from orders where user_id = $1 and course_id = $2", [user.id, course.id]);
    if (!prior) notFound();
  }
  const open = enrolmentOpen(course);
  const verify = await mustVerifyEmail(user);
  const paid = course.price_paise > 0;
  const gateway = gatewayReady();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
      <PageHeader title="Checkout" description={course.title} back={{ href: `/courses/${course.slug}`, label: "Back to course" }} />

      {enrolled && (
        <Alert tone="success">
          You are already enrolled in this course. <Link href={`/learn/${course.slug}`} className="link">Start learning</Link>
        </Alert>
      )}
      {!enrolled && !open && (
        <Alert tone="warn">
          Enrolment for this course has not opened yet. <Link href="/contact" className="link">Contact the academy</Link> and we will let you know when it opens.
        </Alert>
      )}
      {!enrolled && open && verify && (
        <div className="space-y-4">
          <Alert tone="warn">Please verify your email address before enrolling. <Link href="/contact" className="link">Need help?</Link></Alert>
          <VerifyBanner />
        </div>
      )}
      {!enrolled && open && !verify && paid && !gateway && (
        <Alert tone="warn">
          Online payments are not available right now. Please <Link href="/contact" className="link">send an enquiry</Link> or contact support.
        </Alert>
      )}

      {!enrolled && open && !verify && (!paid || gateway) && (
        <div className="card mt-6 grid gap-8 p-6 lg:grid-cols-[200px_1fr]">
          <img src={course.thumbnail_url} alt={course.thumbnail_alt || course.title} className="h-36 w-full rounded-lg object-cover lg:h-full" />
          <CheckoutForm
            courseId={course.id}
            slug={course.slug}
            title={course.title}
            pricePaise={course.price_paise}
            validityDays={course.validity_days}
            student={{ name: user.full_name, email: user.email, mobile: user.mobile }}
          />
        </div>
      )}
    </div>
  );
}
