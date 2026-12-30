import Link from "next/link";
import { myCertificates } from "@/components/student/data";
import { Empty, PageHeader } from "@/components/ui";
import { date } from "@/lib/format";
import { requireUser } from "@/lib/session";

export default async function CertificatesPage() {
  const user = await requireUser("/dashboard/certificates");
  const rows = await myCertificates(user.id);

  return (
    <div>
      <PageHeader title="Certificates" description="Certificates of completion issued after you finish a course that awards them." />
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.certificate_no} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">{c.title}</h2>
                <p className="mt-1 text-sm text-muted">Issued {date(c.completed_at)} · {c.certificate_no}</p>
              </div>
              <Link href={`/certificates/${c.certificate_no}`} className="btn btn-outline btn-sm">View certificate</Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card"><Empty title="No certificates yet">When you complete a course that awards a certificate, it will appear here.</Empty></div>
      )}
    </div>
  );
}
