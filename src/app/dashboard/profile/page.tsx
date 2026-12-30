import { ActionButton, ActionForm, Checkbox, Field } from "@/components/form";
import { mySessions } from "@/components/student/data";
import { PageHeader } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");
  const sessions = await mySessions(user.id);

  return (
    <div className="space-y-8">
      <PageHeader title="Profile" description="Your details, notification preferences, password and signed-in devices." />

      <section className="panel">
        <h2 className="panel-title">Personal details</h2>
        <div className="mt-5">
          <ActionForm action="account.update" submit="Save profile">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" name="full_name" required defaultValue={user.full_name} />
              <Field label="Mobile" name="mobile" required={user.role === "student"} defaultValue={user.mobile} />
              <Field label="Email" name="email_display" defaultValue={user.email} disabled />
              <Field label="College" name="college" defaultValue={user.college} />
              <Field label="Qualification" name="qualification" defaultValue={user.qualification} />
              <Field label="Interest" name="interest" defaultValue={user.interest} wrap="sm:col-span-2" />
            </div>
            <div className="space-y-3">
              <Checkbox label="Email notifications" name="email_notifications" defaultChecked={user.email_notifications} />
              <Checkbox label="WhatsApp updates" name="whatsapp_opt_in" defaultChecked={user.whatsapp_opt_in} />
              <Checkbox label="Academy news and offers" name="marketing_opt_in" defaultChecked={user.marketing_opt_in} />
            </div>
          </ActionForm>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Change password</h2>
        <div className="mt-5">
          <ActionForm action="account.password" submit="Update password">
            <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
            <Field label="New password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
            <Field label="Confirm new password" name="confirm" type="password" required autoComplete="new-password" />
          </ActionForm>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Active sessions</h2>
        <ul className="mt-4 divide-y divide-line">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-navy">{s.id === user.session_id ? "This device" : s.kind === "api" ? "App session" : "Browser session"}</p>
                <p className="text-xs text-muted">{s.user_agent || "Unknown device"} · {s.ip || "Unknown IP"} · Last seen {dateTime(s.last_seen_at)}</p>
              </div>
              {s.id !== user.session_id && <ActionButton action="account.revokeSession" data={{ id: s.id }} confirm="Sign out this session?">Revoke</ActionButton>}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2 className="panel-title">Your data</h2>
        <p className="mt-2 text-sm text-muted">Download a JSON copy of the personal data held for this account.</p>
        <a href="/api/account/export" className="btn btn-outline mt-4">Download my data</a>
      </section>

      {user.role === "student" && (
        <section className="panel border-red-200">
          <h2 className="panel-title">Delete account</h2>
          <p className="mt-2 text-sm text-muted">This erases your personal details and learning history. Payment records are retained where the law requires it.</p>
          <div className="mt-5">
            <ActionForm action="account.delete" submit="Delete my account" submitClass="btn btn-danger" confirm="Delete your account permanently?">
              <Field label="Confirm with your password" name="password" type="password" required autoComplete="current-password" />
            </ActionForm>
          </div>
        </section>
      )}
    </div>
  );
}
