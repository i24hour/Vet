import Link from "next/link";
import { ActionForm, Field } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { FormSection } from "@/components/admin/ui";
import { requireStaff } from "@/lib/session";

export default async function AdminAccountPage() {
  const user = await requireStaff();
  return (
    <>
      <PageHeader title="Account" description="Change your password or open the full profile page." />
      <div className="grid gap-5 lg:grid-cols-2">
        <FormSection title="Signed in">
          <p className="text-sm">{user.full_name}</p>
          <p className="text-sm text-muted">{user.email}</p>
          <Link href="/dashboard/profile" className="btn btn-outline mt-4">Open profile</Link>
        </FormSection>
        <FormSection title="Change password">
          <ActionForm action="account.password" submit="Change password" className="space-y-4">
            <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
            <Field label="New password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
            <Field label="Confirm new password" name="confirm" type="password" required autoComplete="new-password" />
          </ActionForm>
        </FormSection>
      </div>
    </>
  );
}
