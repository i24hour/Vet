import { ActionForm } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";

export const metadata = { title: "Verify Email", robots: { index: false }, referrer: "no-referrer" as const };

// Confirmation needs a click so that email link scanners cannot consume the token.
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Verify your email" subtitle="Confirm your email address to secure your account.">
      <ActionForm action="auth.verify" data={{ token: typeof token === "string" ? token : "" }} submit="Verify email address" submitClass="btn btn-primary w-full">{null}</ActionForm>
    </AuthCard>
  );
}
