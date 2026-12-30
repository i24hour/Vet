import Link from "next/link";
import { ActionForm, Field } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";

export const metadata = { title: "Choose a New Password", robots: { index: false }, referrer: "no-referrer" as const };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Choose a new password">
      {typeof token === "string" && token ? (
        <ActionForm action="auth.reset" data={{ token }} submit="Update password" submitClass="btn btn-primary w-full">
          <Field label="New password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters with a letter and a number." />
          <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required />
        </ActionForm>
      ) : <p>This link is incomplete. <Link href="/forgot-password" className="link">Request a new one</Link>.</p>}
    </AuthCard>
  );
}
