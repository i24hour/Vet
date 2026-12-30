import { notFound } from "next/navigation";
import { ActionForm, Hidden, Select, TextArea } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { FormSection } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { ENQUIRY_STATUSES } from "@/lib/enquiries";
import { dateTime, label } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function EnquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("enquiries");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const e = await db.one("select e.*, c.title as course_title from enquiries e left join courses c on c.id = e.course_id where e.id = $1", [id]);
  if (!e) notFound();
  const notes = await db.query(
    "select n.*, u.full_name from enquiry_notes n left join users u on u.id = n.author_id where n.enquiry_id = $1 order by n.created_at",
    [id],
  );
  const wa = e.mobile.replace(/\D/g, "");
  const waLink = wa.length === 10 ? `https://wa.me/91${wa}` : `https://wa.me/${wa}`;

  return (
    <>
      <PageHeader title={e.ref_no} description={`${e.name} · ${label(e.kind)}`} back={{ href: "/admin/enquiries", label: "Enquiries" }} />
      <div className="mb-5 flex flex-wrap gap-2">
        <a href={`tel:${e.mobile}`} className="btn btn-outline btn-sm">Call</a>
        <a href={waLink} className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a href={`mailto:${e.email}`} className="btn btn-outline btn-sm">Email</a>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <FormSection title="Enquiry">
          <dl className="space-y-2 text-sm">
            <div><dt className="text-muted">Status</dt><dd><Status value={e.status} /></dd></div>
            <div><dt className="text-muted">Mobile</dt><dd>{e.mobile}</dd></div>
            <div><dt className="text-muted">Email</dt><dd>{e.email}</dd></div>
            <div><dt className="text-muted">College</dt><dd>{e.college || "—"}</dd></div>
            <div><dt className="text-muted">Qualification</dt><dd>{e.qualification || "—"}</dd></div>
            <div><dt className="text-muted">Course</dt><dd>{e.course_title || e.course_interest || "—"}</dd></div>
            <div><dt className="text-muted">Preferred contact</dt><dd>{label(e.contact_method)}</dd></div>
            <div><dt className="text-muted">Received</dt><dd>{dateTime(e.created_at)}</dd></div>
          </dl>
          <p className="mt-4 whitespace-pre-wrap text-sm">{e.message}</p>
        </FormSection>
        <div className="space-y-5 lg:col-span-2">
          <FormSection title="Update status">
            <ActionForm action="admin.enquiry.status" submit="Save status" className="flex flex-wrap items-end gap-3">
              <Hidden name="id" value={id} />
              <Select label="Status" name="status" defaultValue={e.status} options={ENQUIRY_STATUSES.map((s) => ({ value: s, label: label(s) }))} wrap="min-w-56" />
            </ActionForm>
          </FormSection>
          <FormSection title="Internal note">
            <ActionForm action="admin.enquiry.note" submit="Add note" reset>
              <Hidden name="id" value={id} />
              <TextArea label="Note" name="body" required rows={3} />
            </ActionForm>
          </FormSection>
          <FormSection title="Email reply" description="The reply is emailed to the enquirer and stored on this record.">
            <ActionForm action="admin.enquiry.reply" submit="Send reply" reset>
              <Hidden name="id" value={id} />
              <TextArea label="Reply" name="body" required rows={4} />
            </ActionForm>
          </FormSection>
          <FormSection title="History">
            {notes.length === 0 ? <Empty title="No notes yet">Internal notes and email replies will appear here.</Empty> : (
              <ul className="space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-lg border border-line p-3 text-sm">
                    <p className="text-xs text-muted">{n.is_reply ? "Email reply" : "Note"} · {n.full_name || "Staff"} · {dateTime(n.created_at)}</p>
                    <p className="mt-1 whitespace-pre-wrap">{n.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </FormSection>
        </div>
      </div>
    </>
  );
}
