import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, Checkbox, Field, Select } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";
import { safePath } from "@/lib/format";
import { listCourses } from "@/lib/learning";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Register", description: "Create your free TOPICALLY student account.", alternates: { canonical: "/register" } };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const q = await searchParams;
  const next = safePath(typeof q.next === "string" ? q.next : "", "");
  if (await currentUser()) redirect(next || "/dashboard");
  const courses = await listCourses();
  const pre = courses.find((c) => next === `/checkout/${c.slug}`)?.title ?? "";
  return (
    <AuthCard wide title="Create your account" subtitle="Join TOPICALLY to track progress, take tests and enrol in courses.">
      <ActionForm action="auth.register" data={{ next }} submit="Create account" submitClass="btn btn-primary w-full">
        <div className="absolute -left-[9999px]" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" name="full_name" autoComplete="name" required wrap="sm:col-span-2" />
          <Field label="Email address" name="email" type="email" autoComplete="email" required />
          <Field label="Mobile number" name="mobile" type="tel" autoComplete="tel" inputMode="tel" required />
          <Field label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters with a letter and a number." />
          <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" required />
          <Field label="College or institution (optional)" name="college" wrap="sm:col-span-2" />
          <Select label="Course or examination interest" name="interest" required placeholder="Select your interest" defaultValue={pre} wrap="sm:col-span-2"
            options={[...courses.map((c) => c.title), "BVSc & AH university examinations", "Other / not sure yet"]} />
        </div>
        <div className="space-y-3">
          <Checkbox name="consent" label={<>I agree to the <Link href="/terms" target="_blank" className="link">Terms and Conditions</Link> and <Link href="/privacy" target="_blank" className="link">Privacy Policy</Link>.</>} />
          <Checkbox name="whatsapp_opt_in" label="Send me class reminders and updates on WhatsApp (optional)." />
          <Checkbox name="marketing_opt_in" label="Email me about new courses and offers (optional)." />
        </div>
      </ActionForm>
      <p className="mt-7 border-t border-line pt-6 text-center text-sm text-muted">Already registered? <Link className="link" href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Log in</Link></p>
    </AuthCard>
  );
}
