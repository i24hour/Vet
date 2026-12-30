import Link from "next/link";
import { ActionForm, Field } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";
import { Alert } from "@/components/ui";
import { devMailbox, integrations } from "@/lib/config";

export const metadata = { title: "Forgot Password", robots: { index: false } };

export default function Forgot() {
  const available = integrations.email() || devMailbox();
  return (
    <AuthCard title="Reset your password" subtitle="Enter your registered email and we will send you a reset link.">
      {available ? (
        <ActionForm action="auth.forgot" submit="Send reset link" submitClass="btn btn-primary w-full" done>
          <Field label="Email address" name="email" type="email" autoComplete="email" required />
        </ActionForm>
      ) : <Alert tone="warn">Password reset by email is not available yet. Please <Link href="/contact" className="underline">contact support</Link>.</Alert>}
      <p className="mt-6 text-center text-sm"><Link href="/login" className="link">Back to login</Link></p>
    </AuthCard>
  );
}
