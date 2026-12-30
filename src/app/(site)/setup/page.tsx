import { notFound } from "next/navigation";
import { ActionForm, Field } from "@/components/form";
import { AuthCard } from "@/components/site/auth-card";
import { env } from "@/lib/config";
import { db, isReadOnly } from "@/lib/db";

export const metadata = { title: "Administrator Setup", robots: { index: false } };

export default async function Setup() {
  if (env("ADMIN_SETUP_TOKEN").length < 16 || (await isReadOnly()) || (await db.one("select 1 from users where role = 'super_admin'"))) notFound();
  return (
    <AuthCard title="Create the owner account" subtitle="This one-time page creates the first Super Admin.">
      <ActionForm action="auth.setup" submit="Create Super Admin" submitClass="btn btn-primary w-full">
        <Field label="Setup token" name="token" type="password" required autoComplete="off" />
        <Field label="Full name" name="full_name" required />
        <Field label="Email address" name="email" type="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" required />
      </ActionForm>
    </AuthCard>
  );
}
