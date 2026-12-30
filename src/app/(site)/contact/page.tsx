import { GraduationCap, LifeBuoy, BookOpen } from "lucide-react";
import { EnquiryForm } from "@/components/site/enquiry";
import { FaqList, contactItems, defaultsFor, socials } from "@/components/site/parts";
import { PageHero } from "@/components/ui";
import { BRAND } from "@/lib/config";
import { db } from "@/lib/db";
import { listCourses } from "@/lib/learning";
import { meta } from "@/lib/seo";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = meta("Contact Us", "Contact TOPICALLY Veterinary & Animal Science Academy for admissions, course enquiries and technical support.", "/contact");

export default async function Contact() {
  const [s, courses, user, faqs] = await Promise.all([getSettings(), listCourses(), currentUser(), db.query<any>("select id, question, answer from faqs where published and course_id is null order by position")]);
  const items = contactItems(s);
  const links = socials(s);
  return (
    <>
      <PageHero eyebrow="Contact us" title="We are here to help">Reach out about admissions, a specific course or any technical difficulty.</PageHero>
      <div className="container-x grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-6">
          <div className="on-dark rounded-xl bg-navy p-7 text-white/80">
            <h2 className="text-2xl font-semibold">{BRAND}</h2>
            {items.length > 0 ? (
              <ul className="mt-6 space-y-5">
                {items.map((i) => (
                  <li key={i.label} className="flex gap-4"><i.icon className="mt-0.5 size-5 shrink-0 text-gold" /><div><p className="text-xs tracking-wider text-white/55 uppercase">{i.label}</p>{i.href ? <a href={i.href} className="break-all text-white hover:text-gold">{i.value}</a> : <p className="whitespace-pre-line text-white">{i.value}</p>}</div></li>
                ))}
              </ul>
            ) : <p className="mt-4 leading-relaxed">Send us a message using this form. You will receive a reference number, and our team will reply through your preferred contact method.</p>}
            {links.length > 0 && (
              <div className="mt-7 border-t border-white/10 pt-6"><p className="text-xs tracking-wider text-white/55 uppercase">Follow us</p>
                <div className="mt-3 flex flex-wrap gap-2">{links.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">{l}</a>)}</div></div>
            )}
          </div>
          <div className="panel space-y-5">
            {[[GraduationCap, "Admissions", "Guidance on choosing the right programme."], [BookOpen, "Course enquiries", "Questions on syllabus, validity and content."], [LifeBuoy, "Technical support", "Help with login, payments and playback."]].map(([I, t, d]: any) => (
              <div key={t} className="flex gap-4"><I className="size-5 shrink-0 text-teal" /><div><p className="font-medium text-navy">{t}</p><p className="text-sm text-muted">{d}</p></div></div>
            ))}
          </div>
        </div>
        <div className="panel sm:p-9">
          <h2 className="mb-6 text-2xl font-semibold">Send us a message</h2>
          <EnquiryForm contact courses={courses.map(({ id, title }) => ({ id, title }))} defaults={defaultsFor(user)} />
        </div>
      </div>
      {faqs.length > 0 && (
        <section id="faq" className="bg-white py-16"><div className="container-x max-w-4xl"><h2 className="mb-8 text-3xl font-semibold">Frequently asked questions</h2><FaqList faqs={faqs} /></div></section>
      )}
    </>
  );
}
