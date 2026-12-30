import { ActionForm, Field, Hidden, Select, TextArea } from "@/components/form";
import { myEnquiries, publishedCoursesForForm } from "@/components/student/data";
import { Empty, PageHeader, Status } from "@/components/ui";
import { dateTime, label } from "@/lib/format";
import { requireUser } from "@/lib/session";

export default async function SupportPage() {
  const user = await requireUser("/dashboard/support");
  const [enquiries, courses] = await Promise.all([myEnquiries(user.id), publishedCoursesForForm()]);

  return (
    <div className="space-y-10">
      <PageHeader title="Support" description="Send a technical, payment, course or admission request. Replies from the academy appear below." />

      <section className="panel">
        <h2 className="panel-title">New request</h2>
        <div className="mt-5">
          <ActionForm action="enquiry.submit" data={{ started: Date.now() }} submit="Send request" reset>
            <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Type" name="kind" required defaultValue="technical" options={[
                { value: "technical", label: "Technical" },
                { value: "payment", label: "Payment" },
                { value: "course", label: "Course" },
                { value: "admission", label: "Admission" },
                { value: "other", label: "Other" },
              ]} />
              <Select label="Preferred contact" name="contact_method" defaultValue="email" options={[
                { value: "phone", label: "Phone" }, { value: "whatsapp", label: "WhatsApp" }, { value: "email", label: "Email" },
              ]} />
              <Field label="Name" name="name" required defaultValue={user.full_name} />
              <Field label="Mobile" name="mobile" required defaultValue={user.mobile} />
              <Field label="Email" name="email" type="email" required defaultValue={user.email} wrap="sm:col-span-2" />
              <Field label="College" name="college" defaultValue={user.college} />
              <Field label="Qualification" name="qualification" defaultValue={user.qualification} />
              <Select label="Course (optional)" name="course_id" placeholder="Not related to a specific course" defaultValue="" wrap="sm:col-span-2"
                options={courses.map((c) => ({ value: c.id, label: c.title }))} />
              <TextArea label="Message" name="message" required wrap="sm:col-span-2" />
            </div>
            <Hidden name="course_interest" value="" />
          </ActionForm>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your requests</h2>
        {enquiries.length ? (
          <ul className="space-y-4">
            {enquiries.map((e) => (
              <li key={e.id} className="card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{e.ref_no}</h3>
                  <Status value={e.status} />
                  <span className="text-sm text-muted">{label(e.kind)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate">{e.message}</p>
                <p className="mt-2 text-xs text-muted">{dateTime(e.created_at)}{e.course_interest ? ` · ${e.course_interest}` : ""}</p>
                {e.replies.length > 0 && (
                  <ul className="mt-4 space-y-3 border-t border-line pt-4">
                    {e.replies.map((r, i) => (
                      <li key={`${e.id}-${i}`} className="rounded-lg bg-teal-soft/50 px-4 py-3 text-sm">
                        <p className="text-xs font-semibold tracking-wide text-teal-dark uppercase">Academy reply</p>
                        <p className="mt-1 whitespace-pre-wrap">{r.body}</p>
                        <p className="mt-1 text-xs text-muted">{dateTime(r.created_at)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="card"><Empty title="No requests yet">When you send a support request, it will be listed here with any replies.</Empty></div>
        )}
      </section>
    </div>
  );
}
