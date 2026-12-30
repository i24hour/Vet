import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, Field } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";
import { Alert } from "@/components/ui";
import { safePath } from "@/lib/format";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Student Login", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const next = safePath(typeof q.next === "string" ? q.next : "", "");
  if (await currentUser()) redirect(next || "/dashboard");
  return (
    <AuthCard title="Welcome back" subtitle={next.startsWith("/checkout") ? "Log in or create an account to continue with enrolment." : "Log in to continue your learning."}>
      <div className="mb-5 space-y-3 empty:hidden">
        {q.reset && <Alert tone="success">Your password has been updated. Please log in.</Alert>}
        {q.verified && <Alert tone="success">Your email is verified. Please log in.</Alert>}
      </div>
      <ActionForm action="auth.login" data={{ next }} submit="Log in" submitClass="btn btn-primary w-full">
        <Field label="Email address" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <p className="text-right text-sm"><Link href="/forgot-password" className="link">Forgot password?</Link></p>
      </ActionForm>
      <p className="mt-7 border-t border-line pt-6 text-center text-sm text-muted">New to TOPICALLY? <Link className="link" href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>Create an account</Link></p>
    </AuthCard>
  );
}
