import { PrintButton } from "@/components/form";
import { certificateByNo } from "@/components/student/data";
import { Logo } from "@/components/ui";
import { BRAND } from "@/lib/config";
import { date } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export default async function CertificatePage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  const cert = await certificateByNo(decodeURIComponent(no));
  const settings = await getSettings();

  if (!cert) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <Logo light={false} />
        <h1 className="mt-8 text-3xl font-semibold">Certificate not found</h1>
        <p className="mt-3 text-muted">No certificate matches this number. Check the number and try again.</p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-mist px-4 py-10">
      <div className="no-print mx-auto mb-6 flex max-w-3xl justify-end"><PrintButton /></div>
      <article className="mx-auto max-w-3xl border-[10px] border-navy bg-white px-8 py-12 text-center shadow-lift sm:px-16">
        <div className="flex justify-center"><Logo light={false} /></div>
        <p className="mt-8 text-xs font-semibold tracking-[0.22em] text-gold-dark uppercase">Certificate of completion</p>
        <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">This is to certify that</h1>
        <p className="mt-6 font-serif text-3xl text-teal-dark">{cert.full_name}</p>
        <p className="mt-6 text-slate">has completed the course</p>
        <p className="mt-2 font-serif text-2xl text-navy">{cert.title}</p>
        <p className="mt-6 text-sm text-muted">Awarded on {date(cert.completed_at)}</p>
        <p className="mt-8 text-sm text-muted">Certificate number {cert.certificate_no}</p>
        <p className="mt-10 text-xs text-muted">{settings.legal_name || BRAND}</p>
        {cert.status !== "active" && <p className="mt-4 text-sm text-red-700">This enrolment is no longer active. The certificate record is retained for verification.</p>}
      </article>
      <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-muted">Verify this certificate by opening this page with the certificate number.</p>
    </div>
  );
}
