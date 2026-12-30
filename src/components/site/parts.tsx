import Link from "next/link";
import { ArrowRight, Clock, GraduationCap, Languages, Mail, Phone, MessageCircle, MapPin } from "lucide-react";
import type { Course } from "@/lib/learning";
import type { Settings } from "@/lib/settings";
import type { User } from "@/lib/auth";
import { date, lines, rupees, validity } from "@/lib/format";
import { Accordion, Logo } from "../ui";

export const defaultsFor = (u: User | null) => (u ? { name: u.full_name, email: u.email, mobile: u.mobile, college: u.college, qualification: u.qualification } : undefined);

export function CourseCard({ c, priority }: { c: Course; priority?: boolean }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/courses/${c.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-slate" tabIndex={-1} aria-hidden="true">
        <img src={c.thumbnail_url || "/images/fallback.webp"} alt={c.thumbnail_alt || c.title} loading={priority ? "eager" : "lazy"} className="size-full object-cover transition duration-700 group-hover:scale-105" />
        <span className="absolute top-3 left-3 rounded bg-navy/85 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">{c.category}</span>
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {c.exam && <p className="text-xs font-semibold tracking-wider text-gold-dark uppercase">{c.exam}</p>}
        <h3 className="mt-2 text-xl leading-snug font-semibold"><Link href={`/courses/${c.slug}`} className="transition hover:text-teal-dark">{c.title}</Link></h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{c.short_description}</p>
        <ul className="mt-4 space-y-2 text-[13px] text-slate">
          <li className="flex gap-2"><GraduationCap className="mt-0.5 size-4 shrink-0 text-teal" aria-label="Audience" /><span className="line-clamp-2">{c.audience}</span></li>
          <li className="flex flex-wrap gap-x-4 gap-y-2">
            <span className="flex items-center gap-2"><Languages className="size-4 text-teal" aria-label="Language" />{c.language}</span>
            <span className="flex items-center gap-2"><Clock className="size-4 text-teal" aria-label="Validity" />{validity(c.validity_days)}</span>
          </li>
        </ul>
        <div className="mt-auto pt-5">
          <div className="flex items-baseline gap-2 border-t border-line pt-4">
            <span className="font-serif text-2xl font-semibold text-navy">{rupees(c.price_paise)}</span>
            {!c.price_confirmed && <span className="text-xs text-muted">Proposed fee</span>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link href={`/courses/${c.slug}`} className="btn btn-outline px-3" aria-label={`View details of ${c.title}`}>View Details</Link>
            <Link href={`/checkout/${c.slug}`} className="btn btn-primary px-3" aria-label={`Enrol now in ${c.title}`}>Enrol Now</Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ExamCard({ c }: { c: Course }) {
  return (
    <article className="group grid overflow-hidden rounded-xl border border-white/10 bg-slate transition hover:border-gold/50 sm:grid-cols-[2fr_3fr]">
      <div className="relative min-h-52 overflow-hidden">
        <img src={c.thumbnail_url || "/images/fallback.webp"} alt={c.thumbnail_alt || c.title} loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
      </div>
      <div className="flex flex-col p-6 sm:p-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-gold uppercase">{c.exam}</p>
        <h3 className="mt-2.5 text-2xl leading-snug font-semibold">{c.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-white/75">{c.short_description}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-white/85">
          {lines(c.features).slice(0, 3).map((f) => <li key={f} className="flex gap-2.5"><span className="mt-2 size-1.5 shrink-0 rotate-45 bg-gold" />{f}</li>)}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
          <div><p className="font-serif text-2xl font-semibold text-white">{rupees(c.price_paise)}</p><p className="text-xs text-white/60">{c.price_confirmed ? validity(c.validity_days) : `Proposed fee · ${validity(c.validity_days)}`}</p></div>
          <Link href={`/courses/${c.slug}`} className="btn btn-gold btn-sm">View programme <ArrowRight className="size-4" /></Link>
        </div>
      </div>
    </article>
  );
}

export function FaqList({ faqs }: { faqs: { id: string; question: string; answer: string }[] }) {
  return <div className="card px-5 sm:px-7">{faqs.map((f, i) => <Accordion key={f.id} title={f.question} open={i === 0}><p className="whitespace-pre-line">{f.answer}</p></Accordion>)}</div>;
}

export const waLink = (n: string) => { const d = n.replace(/\D/g, ""); return `https://wa.me/${d.length === 10 ? "91" + d : d}`; };

export function contactItems(s: Settings) {
  return [
    s.contact_email && { icon: Mail, label: "Email", value: s.contact_email, href: `mailto:${s.contact_email}` },
    s.contact_phone && { icon: Phone, label: "Phone", value: s.contact_phone, href: `tel:${s.contact_phone.replace(/[^\d+]/g, "")}` },
    s.whatsapp_number && { icon: MessageCircle, label: "WhatsApp", value: s.whatsapp_number, href: waLink(s.whatsapp_number) },
    s.address && { icon: MapPin, label: "Address", value: s.address, href: "" },
    s.support_hours && { icon: Clock, label: "Support hours", value: s.support_hours, href: "" },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href: string }[];
}

export function socials(s: Settings) {
  return ([["Instagram", s.instagram], ["YouTube", s.youtube], ["Facebook", s.facebook], ["Telegram", s.telegram], ["LinkedIn", s.linkedin], ["X", s.x]] as const).filter(([, u]) => /^https:\/\//.test(u));
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function Footer({ s, courses }: { s: Settings; courses: Course[] }) {
  const col = (title: string, items: [string, string][]) => (
    <div>
      <h2 className="font-sans text-sm font-semibold tracking-wider !text-gold uppercase">{title}</h2>
      <ul className="mt-5 space-y-3 text-sm">{items.map(([l, h]) => <li key={h}><Link href={h} className="text-white/70 transition hover:text-white">{l}</Link></li>)}</ul>
    </div>
  );
  const contacts = contactItems(s).filter((c) => c.href);
  return (
    <footer className="on-dark border-t-2 border-gold/70 bg-navy text-white/70">
      <div className="container-x grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-6 font-serif text-lg text-white italic">Learn. Practise. Prepare. Excel.</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed">Structured online education for veterinary and animal science students and examination aspirants.</p>
          {contacts.length > 0 && <ul className="mt-5 space-y-2 text-sm">{contacts.map((c) => <li key={c.label}><a href={c.href} className="flex items-center gap-2 hover:text-white"><c.icon className="size-4 text-gold" />{c.value}</a></li>)}</ul>}
          {socials(s).length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{socials(s).map(([l, u]) => <li key={l}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-block rounded border border-white/20 px-3 py-1 text-xs hover:border-gold hover:text-white">{l}</a></li>)}</ul>}
        </div>
        {col("Courses", courses.slice(0, 6).map((c) => [c.title, `/courses/${c.slug}`]))}
        {col("Academy", [["All Courses", "/courses"], ["About Us", "/about"], ["Articles", "/articles"], ["Contact Us", "/contact"], ["Student Login", "/login"], ["Register", "/register"]])}
        {col("Policies", [["Privacy Policy", "/privacy"], ["Terms and Conditions", "/terms"], ["Refund and Cancellation", "/refund-policy"], ["Image Credits", "/credits"]])}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-white/55 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {s.legal_name || "TOPICALLY Veterinary & Animal Science Academy"}. All rights reserved.</p>
          <p>An independent academy. Not affiliated with ICAR, UPSC or any university.</p>
        </div>
      </div>
    </footer>
  );
}

export function ArticleCard({ a }: { a: any }) {
  return (
    <Link href={`/articles/${a.slug}`} className="card group block overflow-hidden transition hover:shadow-lift">
      <div className="aspect-[16/10] overflow-hidden bg-slate"><img src={a.cover_url || "/images/fallback.webp"} alt={a.cover_alt || a.title} loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" /></div>
      <div className="p-6">
        <p className="text-xs text-muted"><span className="font-semibold text-teal-dark">{a.category}</span> · {date(a.published_at)}</p>
        <h3 className="mt-2.5 text-xl leading-snug font-semibold group-hover:text-teal-dark">{a.title}</h3>
        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">{a.excerpt}</p>
      </div>
    </Link>
  );
}
