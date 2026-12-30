import { ActionForm, Checkbox, Field, TextArea } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { FormSection } from "@/components/admin/ui";
import { INTEGRATION_LABELS, integrations } from "@/lib/config";
import { getSettings } from "@/lib/settings";
import { requireStaff } from "@/lib/session";

export default async function SettingsPage() {
  await requireStaff("settings");
  const s = await getSettings();
  const status = (Object.entries(integrations) as [keyof typeof integrations, () => boolean][]).map(([name, ready]) => ({ name: INTEGRATION_LABELS[name], ready: ready() }));

  return (
    <>
      <PageHeader title="Settings" description="Public site copy, contact details and academy policies." />
      <ActionForm action="admin.settings.save" className="space-y-5" submit="Save settings">
        <FormSection title="Homepage">
          <Field label="Hero title" name="hero_title" defaultValue={s.hero_title} />
          <TextArea label="Hero subtitle" name="hero_subtitle" defaultValue={s.hero_subtitle} rows={2} />
          <TextArea label="Introduction" name="intro" defaultValue={s.intro} rows={4} />
          <TextArea label="About" name="about" defaultValue={s.about} rows={5} />
        </FormSection>
        <FormSection title="Contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact email" name="contact_email" type="email" defaultValue={s.contact_email} />
            <Field label="Contact phone" name="contact_phone" defaultValue={s.contact_phone} />
            <Field label="WhatsApp number" name="whatsapp_number" defaultValue={s.whatsapp_number} />
            <Field label="Support hours" name="support_hours" defaultValue={s.support_hours} />
          </div>
          <TextArea label="Address" name="address" defaultValue={s.address} rows={2} />
        </FormSection>
        <FormSection title="Legal">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Legal name" name="legal_name" defaultValue={s.legal_name} />
            <Field label="GSTIN" name="gstin" defaultValue={s.gstin} />
            <Field label="Grievance officer" name="grievance_officer" defaultValue={s.grievance_officer} />
            <Field label="Grievance email" name="grievance_email" defaultValue={s.grievance_email} />
            <Field label="Jurisdiction" name="jurisdiction" defaultValue={s.jurisdiction} />
          </div>
        </FormSection>
        <FormSection title="Staff notifications">
          <Field label="Notify emails" name="notify_email" defaultValue={s.notify_email} hint="Comma-separated. Falls back to the contact email." />
          <Field label="Notify WhatsApp" name="notify_whatsapp" defaultValue={s.notify_whatsapp} />
        </FormSection>
        <FormSection title="Social links">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instagram" name="instagram" defaultValue={s.instagram} />
            <Field label="YouTube" name="youtube" defaultValue={s.youtube} />
            <Field label="Facebook" name="facebook" defaultValue={s.facebook} />
            <Field label="Telegram" name="telegram" defaultValue={s.telegram} />
            <Field label="LinkedIn" name="linkedin" defaultValue={s.linkedin} />
            <Field label="X" name="x" defaultValue={s.x} />
          </div>
        </FormSection>
        <FormSection title="Policies">
          <Field label="Refund window (days)" name="refund_window_days" defaultValue={s.refund_window_days} />
          <TextArea label="Additional refund policy" name="refund_policy_extra" defaultValue={s.refund_policy_extra} rows={3} />
          <Checkbox label="Require a verified email before enrolment" name="require_verified_email" defaultChecked={s.require_verified_email === "true"} />
          <Checkbox label="Certificates enabled" name="certificates_enabled" defaultChecked={s.certificates_enabled === "true"} />
        </FormSection>
      </ActionForm>

      <section className="panel mt-5">
        <h2 className="panel-title">Integrations</h2>
        <p className="mt-1 text-sm text-muted">Status is read from environment configuration. Secrets are never shown here.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {status.map((i) => (
            <li key={i.name} className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-sm">
              <span>{i.name}</span>
              <span className={i.ready ? "text-emerald-700" : "text-amber-700"}>{i.ready ? "Configured" : "Not configured"}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
