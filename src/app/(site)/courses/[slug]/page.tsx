import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Check, CirclePlay, ClipboardCheck, Clock, FileText, GraduationCap, Languages, Lock, MessagesSquare, MonitorPlay, Radio, ShieldCheck, Tag } from "lucide-react";
import { EnquiryButton } from "@/components/site/enquiry";
import { FaqList, JsonLd, defaultsFor } from "@/components/site/parts";
import { Markdown } from "@/components/markdown";
import { Accordion, Alert, Badge } from "@/components/ui";
import { hasEnrolment, canManageCourse } from "@/lib/access";
import { BRAND } from "@/lib/config";
import { db } from "@/lib/db";
import { label, lines, rupees, validity } from "@/lib/format";
import { courseBySlug, flatLessons, outline } from "@/lib/learning";
import { enrolmentOpen } from "@/lib/payments";
import { meta } from "@/lib/seo";
import { currentUser } from "@/lib/session";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const c = await courseBySlug((await params).slug);
  if (!c || c.status !== "published") return { title: "Course not found" };
  return meta(c.meta_title || c.title, c.meta_description || c.short_description, `/courses/${c.slug}`, c.thumbnail_url);
}

function groups(text: string) {
  const out: { title: string; items: string[] }[] = [];
  for (const l of lines(text)) {
    if (l.startsWith("#")) out.push({ title: l.replace(/^#+\s*/, ""), items: [] });
    else { if (!out.length) out.push({ title: "", items: [] }); out[out.length - 1].items.push(l); }
  }
  return out;
}

const Block = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="scroll-mt-28"><h2 className="mb-5 text-2xl font-semibold sm:text-[1.75rem]">{title}</h2>{children}</section>
);
const Checks = ({ items }: { items: string[] }) => (
  <ul className="grid gap-3.5 sm:grid-cols-2">{items.map((i) => <li key={i} className="flex gap-3 text-[15px] leading-relaxed"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal-soft text-teal"><Check className="size-3.5" strokeWidth={2.5} /></span>{i}</li>)}</ul>
);

export default async function CoursePage({ params }: P) {
  const c = await courseBySlug((await params).slug);
  if (!c) notFound();
  if (c.merged_into) {
    const t = await db.one("select slug from courses where id = $1", [c.merged_into]);
    if (t) permanentRedirect(`/courses/${t.slug}`);
  }
  const user = await currentUser();
  const staff = await canManageCourse(user, c.id);
  if (c.status !== "published" && !staff) notFound();
  const [mods, faqs, tests, resources, live, enrolled] = await Promise.all([
    outline(c.id),
    db.query<any>("select id, question, answer from faqs where published and (course_id = $1 or course_id is null) order by course_id nulls last, position limit 8", [c.id]),
    db.query("select t.id, t.title, t.kind, t.duration_minutes, (select count(*) from questions q where q.test_id = t.id)::int as n from tests t where course_id = $1 and published order by created_at", [c.id]),
    db.query("select kind, count(*)::int as n from resources where course_id = $1 group by kind", [c.id]),
    db.one<{ n: number }>("select count(*)::int as n from live_classes where course_id = $1 and status = 'scheduled' and starts_at > now()", [c.id]),
    user ? hasEnrolment(user.id, c.id) : false,
  ]);
  const lessons = flatLessons(mods);
  const videos = lessons.filter((l) => l.has_video);
  const minutes = videos.reduce((n, l) => n + l.duration_minutes, 0);
  const preview = lessons.find((l) => l.is_preview);
  const open = enrolmentOpen(c);
  const syllabus = groups(c.syllabus);
  const enquiry = { courses: [{ id: c.id, title: c.title }], courseId: c.id, defaults: defaultsFor(user) };

  const info = [
    { icon: MonitorPlay, t: "Recorded lectures", d: c.lectures_info, n: videos.length ? `${videos.length} video lecture${videos.length > 1 ? "s" : ""} available${minutes ? ` · ${Math.round(minutes / 6) / 10} hours` : ""}` : "" },
    { icon: FileText, t: "Study material", d: c.materials_info, n: resources.map((r) => `${r.n} ${label(r.kind)}`).join(" · ") },
    { icon: ClipboardCheck, t: "MCQs and test series", d: c.tests_info, n: tests.length ? `${tests.length} test${tests.length > 1 ? "s" : ""} available` : "" },
    { icon: Radio, t: "Live classes and doubt clearing", d: c.live_info, n: live?.n ? `${live.n} upcoming session${live.n > 1 ? "s" : ""}` : "" },
  ].filter((i) => i.d || i.n);

  const cta = enrolled
    ? <Link href={`/learn/${c.slug}`} className="btn btn-primary btn-lg w-full">Continue Learning</Link>
    : <Link href={`/checkout/${c.slug}`} className="btn btn-primary btn-lg w-full">Enrol Now</Link>;

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Course", name: c.title, description: c.short_description, provider: { "@type": "Organization", name: BRAND },
        ...(open ? { offers: { "@type": "Offer", price: c.price_paise / 100, priceCurrency: "INR", category: c.price_paise ? "Paid" : "Free" } } : {}) }} />
      {c.status !== "published" && <div className="bg-gold-soft px-4 py-2 text-center text-sm text-gold-dark">Staff preview: this course is {c.status}.</div>}
      <section className="on-dark grid-lines bg-navy py-12 text-white/80 sm:py-16">
        <div className="container-x">
          <div className="rise max-w-3xl lg:max-w-[calc(100%-420px)]">
            <nav aria-label="Breadcrumb" className="text-sm text-white/60"><Link href="/courses" className="hover:text-white">Courses</Link> <span className="mx-1.5">/</span> <span>{c.category}</span></nav>
            {c.exam && <p className="eyebrow mt-7">{c.exam}</p>}
            <h1 className="mt-4 text-4xl leading-tight font-semibold sm:text-5xl">{c.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-white/75">{c.short_description}</p>
            <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm">
              <li className="flex items-center gap-2"><Languages className="size-4 text-gold" />{c.language}</li>
              <li className="flex items-center gap-2"><Clock className="size-4 text-gold" />{validity(c.validity_days)}{c.validity_days ? " access" : ""}</li>
              <li className="flex items-center gap-2"><Tag className="size-4 text-gold" />{c.subject || c.category}</li>
            </ul>
          </div>
        </div>
      </section>

      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_370px] lg:gap-12 lg:py-14">
        <aside className="lg:order-2">
          <div className="card overflow-hidden lg:sticky lg:top-24 lg:-mt-72">
            <img src={c.thumbnail_url || "/images/fallback.webp"} alt={c.thumbnail_alt || c.title} className="aspect-[16/10] w-full object-cover" />
            <div className="p-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-serif text-4xl font-semibold text-navy">{rupees(c.price_paise)}</p>
                {!c.price_confirmed && <Badge tone="gold">Proposed fee</Badge>}
              </div>
              <p className="mt-1.5 text-sm text-muted">Validity: {validity(c.validity_days)}</p>
              <div className="mt-6 space-y-3">
                {cta}
                <EnquiryButton {...enquiry} className="btn btn-outline btn-lg w-full"><MessagesSquare className="size-4" />Send Enquiry</EnquiryButton>
              </div>
              {!open && !enrolled && <p className="mt-4 rounded-md bg-gold-soft px-3 py-2.5 text-[13px] leading-relaxed text-[#6f4f17]">Enrolment opens soon. Send an enquiry and we will let you know when admissions begin.</p>}
              {preview && !enrolled && <Link href={`/learn/${c.slug}/${preview.id}`} className="link mt-4 flex items-center justify-center gap-2 text-sm"><CirclePlay className="size-4" />Try a free preview lesson</Link>}
              {c.features && (
                <div className="mt-6 border-t border-line pt-5">
                  <h2 className="font-sans text-sm font-semibold">This course includes</h2>
                  <ul className="mt-3 space-y-2.5 text-sm">{lines(c.features).map((f) => <li key={f} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-teal" />{f}</li>)}</ul>
                </div>
              )}
              <p className="mt-6 flex items-center gap-2 border-t border-line pt-4 text-xs text-muted"><ShieldCheck className="size-4 text-teal" />Secure payment by UPI, card or net banking</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-14">
          <Block id="overview" title="Course overview"><Markdown text={c.description} /></Block>
          {c.objectives && <Block id="objectives" title="Course objectives"><Checks items={lines(c.objectives)} /></Block>}
          {c.outcomes && <Block id="outcomes" title="What you will learn"><div className="panel"><Checks items={lines(c.outcomes)} /></div></Block>}
          {c.audience && (
            <Block id="audience" title="Who this course is for">
              <div className="flex gap-4 rounded-xl border-l-4 border-gold bg-white p-5 shadow-card"><GraduationCap className="size-6 shrink-0 text-teal" /><p className="leading-relaxed whitespace-pre-line">{c.audience}</p></div>
            </Block>
          )}
          {syllabus.length > 0 && (
            <Block id="syllabus" title="Detailed syllabus">
              {c.syllabus_note && !c.syllabus_verified && <div className="mb-5"><Alert tone="warn">{c.syllabus_note}</Alert></div>}
              <div className="space-y-6">
                {syllabus.map((g, gi) => (
                  <div key={gi} className="panel">
                    {g.title && <h3 className="mb-4 border-b border-line pb-3 text-xl font-semibold">{g.title}</h3>}
                    <ol className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                      {g.items.map((it, i) => <li key={i} className="flex gap-3 text-[15px] leading-relaxed"><span className="w-6 shrink-0 font-serif font-semibold text-gold-dark">{String(i + 1).padStart(2, "0")}</span>{it}</li>)}
                    </ol>
                  </div>
                ))}
              </div>
            </Block>
          )}
          {mods.length > 0 && (
            <Block id="structure" title="Course structure">
              <p className="-mt-3 mb-5 text-sm text-muted">{mods.length} modules{lessons.length ? ` · ${lessons.length} lesson${lessons.length > 1 ? "s" : ""} published` : ""}</p>
              <div className="card px-5 sm:px-6">
                {mods.map((m, i) => (
                  <Accordion key={m.id} open={i === 0} title={<><span className="mr-3 text-sm font-semibold text-teal-dark">Module {i + 1}</span>{m.title}</>}>
                    {m.description && <p className="mb-3">{m.description}</p>}
                    <div className="space-y-4">
                      {m.chapters.map((ch) => (
                        <div key={ch.id}>
                          <p className="font-medium text-slate">{ch.title}</p>
                          {ch.lessons.length > 0 && (
                            <ul className="mt-2 space-y-1">
                              {ch.lessons.map((l) => {
                                const can = enrolled || staff || l.is_preview;
                                const inner = <>{can ? <CirclePlay className="size-4 shrink-0 text-teal" /> : <Lock className="size-4 shrink-0" />}<span className="flex-1">{l.title}</span>{l.is_preview && !enrolled && <Badge tone="teal">Free preview</Badge>}{l.duration_minutes > 0 && <span className="text-xs">{l.duration_minutes} min</span>}</>;
                                return <li key={l.id}>{can ? <Link href={`/learn/${c.slug}/${l.id}`} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm text-navy hover:bg-mist">{inner}</Link> : <div className="flex items-center gap-3 px-2 py-2 text-sm">{inner}</div>}</li>;
                              })}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </Accordion>
                ))}
              </div>
            </Block>
          )}
          {info.length > 0 && (
            <Block id="learning" title="How you will learn">
              <div className="grid gap-5 sm:grid-cols-2">
                {info.map((i) => (
                  <div key={i.t} className="panel">
                    <i.icon className="size-6 text-teal" strokeWidth={1.6} />
                    <h3 className="mt-4 text-lg font-semibold">{i.t}</h3>
                    {i.d && <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted">{i.d}</p>}
                    {i.n && <p className="mt-3 text-sm font-medium text-teal-dark">{i.n}</p>}
                  </div>
                ))}
              </div>
              {tests.length > 0 && (
                <ul className="card mt-5 divide-y divide-line">
                  {tests.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"><span className="font-medium text-navy">{t.title}</span><span className="text-muted">{label(t.kind)} · {t.n} questions · {t.duration_minutes} min</span></li>)}
                </ul>
              )}
            </Block>
          )}
          {faqs.length > 0 && <Block id="faq" title="Frequently asked questions"><FaqList faqs={faqs} /></Block>}
          <div className="on-dark flex flex-col items-start justify-between gap-5 rounded-xl bg-navy p-7 sm:flex-row sm:items-center">
            <div><h2 className="text-2xl font-semibold">Have a question about this course?</h2><p className="mt-1.5 text-white/70">Our admissions team will get back to you.</p></div>
            <EnquiryButton {...enquiry} className="btn btn-gold" />
          </div>
        </div>
      </div>
    </>
  );
}
