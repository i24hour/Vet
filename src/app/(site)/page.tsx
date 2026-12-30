import Link from "next/link";
import { ArrowRight, BookOpenCheck, ChartNoAxesColumn, ClipboardCheck, FileText, Layers, MessagesSquare, MonitorPlay, Quote, Radio, Shuffle, Target, Timer, Trophy, Compass, PenLine, Repeat, Award, Headphones } from "lucide-react";
import { ArticleCard, CourseCard, ExamCard, FaqList, JsonLd, contactItems, defaultsFor } from "@/components/site/parts";
import { EnquiryButton } from "@/components/site/enquiry";
import { SectionHead } from "@/components/ui";
import { BRAND, siteUrl } from "@/lib/config";
import { db } from "@/lib/db";
import { listCourses } from "@/lib/learning";
import { altFor, meta } from "@/lib/seo";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = {
  ...meta("TOPICALLY", "Structured veterinary and animal science courses, recorded lectures, MCQ practice and mock tests for BVSc & AH, ICAR AIEEA PG and UPSC preparation.", "/"),
  title: { absolute: `${BRAND} | Online Veterinary Courses` },
};

const WHY = [
  { icon: Layers, title: "Topic-by-topic structure", text: "Every course is organised into modules, chapters and lessons, so you always know what to study next." },
  { icon: Target, title: "Built around examinations", text: "Syllabi and practice questions focus on what university and competitive examinations ask." },
  { icon: BookOpenCheck, title: "Lectures, notes and tests together", text: "Recorded lectures, study material and question practice sit side by side in one learning space." },
  { icon: ChartNoAxesColumn, title: "Honest progress tracking", text: "See completed lessons, scores and subject-wise strengths drawn from your own work." },
];
const METHOD = [
  { icon: Compass, step: "Learn", text: "Understand each concept through structured lectures and concise notes." },
  { icon: PenLine, step: "Practise", text: "Apply what you learned with topic-wise questions and numerical problems." },
  { icon: Repeat, step: "Prepare", text: "Revise with focused material and full-length timed mock examinations." },
  { icon: Award, step: "Excel", text: "Review your performance, close the gaps and walk into the exam prepared." },
];
const AUDIENCE = ["BVSc & AH students", "Veterinary graduates", "Postgraduate aspirants", "ICAR AIEEA PG", "UPSC AHVS optional", "Animal science students"];
const TEST_FEATURES = [
  { icon: Timer, title: "Timed examinations", text: "Practise under real exam conditions with automatic submission." },
  { icon: ClipboardCheck, title: "Exam-specific marking", text: "Negative marking and schemes matched to each examination." },
  { icon: Shuffle, title: "Varied practice", text: "Topic-wise, subject-wise, full-length and previous-year formats." },
  { icon: Trophy, title: "Instant analysis", text: "Scores, accuracy and subject-wise performance after every test." },
];

export default async function Home() {
  const [s, courses, user, faqs, testimonials, articles, freeTest] = await Promise.all([
    getSettings(), listCourses(), currentUser(),
    db.query<any>("select id, question, answer from faqs where published and course_id is null order by position limit 6"),
    db.query("select * from testimonials where verified order by created_at desc limit 6"),
    db.query("select slug, title, excerpt, category, cover_url, cover_alt, published_at from articles where published order by published_at desc limit 3"),
    db.one("select t.id, t.title, t.duration_minutes, t.marks_correct, t.negative_marks, (select count(*) from questions q where q.test_id = t.id)::int as n from tests t where t.published and t.course_id is null and (t.available_until is null or t.available_until > now()) order by t.created_at desc limit 1"),
  ]);
  const exams = courses.filter((c) => c.category === "Exam Preparation");
  const subjects = courses.filter((c) => c.category !== "Exam Preparation");
  const featured = [...subjects.filter((c) => c.featured), ...subjects.filter((c) => !c.featured)].slice(0, 6);
  const contacts = contactItems(s).filter((c) => c.href);
  const options = courses.map(({ id, title }) => ({ id, title }));

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "EducationalOrganization", name: BRAND, url: siteUrl(), slogan: "Learn. Practise. Prepare. Excel." }} />

      <section className="on-dark relative overflow-hidden bg-navy text-white/80">
        <div className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" aria-hidden />
        <div className="container-x relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.08fr_1fr] lg:py-24">
          <div className="rise">
            <p className="eyebrow">Learn. Practise. Prepare. Excel.</p>
            <h1 className="mt-6 text-[2.6rem] leading-[1.08] font-semibold sm:text-6xl lg:text-[4rem]">{s.hero_title}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{s.hero_subtitle}</p>
            <div className="mt-9 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap [&>a]:px-3 sm:[&>a]:px-7 [&>a:first-child]:col-span-2">
              <Link href="/courses" className="btn btn-primary btn-lg">Explore Courses <ArrowRight className="size-4" /></Link>
              {user ? <Link href="/dashboard" className="btn btn-ghost btn-lg">Go to Dashboard</Link> : (
                <>
                  <Link href="/register" className="btn btn-gold btn-lg">Register Now</Link>
                  <Link href="/login" className="btn btn-ghost btn-lg">Student Login</Link>
                </>
              )}
            </div>
          </div>
          <div className="rise relative mx-auto w-full max-w-xl [animation-delay:120ms] lg:max-w-none">
            <div className="absolute -top-3 -right-3 hidden size-full rounded-t-[10rem] rounded-b-xl border border-gold/50 sm:block" aria-hidden />
            <img src="/images/hero.webp" alt={altFor("/images/hero.webp")} fetchPriority="high" className="relative aspect-[5/4] w-full rounded-t-[6rem] rounded-b-xl object-cover sm:aspect-[1/1] sm:rounded-t-[10rem] lg:aspect-[10/11]" />
            <div className="absolute -bottom-6 left-4 right-4 flex items-center gap-4 rounded-xl border border-white/10 bg-slate/95 p-4 shadow-2xl backdrop-blur sm:right-auto sm:-left-8">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold"><GraduationIcon /></span>
              <div><p className="font-serif text-lg font-semibold text-white">From first year to final exam</p><p className="text-xs text-white/65">BVSc &amp; AH · ICAR AIEEA PG · UPSC</p></div>
            </div>
          </div>
        </div>
        <div className="relative mt-6 border-t border-white/10 bg-white/[0.03]">
          <ul className="container-x flex flex-wrap justify-center gap-x-8 gap-y-3 py-6 text-sm text-white/70 lg:justify-between">
            {AUDIENCE.map((a) => <li key={a} className="flex items-center gap-2.5"><span className="size-1.5 rotate-45 bg-gold" />{a}</li>)}
          </ul>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative">
            <img src="/images/about.webp" alt={altFor("/images/about.webp")} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
            <div className="absolute -right-4 -bottom-4 -z-0 hidden h-32 w-32 border-r-2 border-b-2 border-gold sm:block" aria-hidden />
          </div>
          <div>
            <p className="eyebrow">About the academy</p>
            <h2 className="h-section">A disciplined home for veterinary learning</h2>
            <p className="mt-6 text-[17px] leading-relaxed whitespace-pre-line text-muted">{s.intro}</p>
            <Link href="/about" className="link mt-7 inline-flex items-center gap-2">More about TOPICALLY <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section">
          <div className="container-x">
            <SectionHead eyebrow="Featured courses" title="Master the core subjects" action={<Link href="/courses" className="btn btn-outline">View all courses <ArrowRight className="size-4" /></Link>}>
              Subject courses that follow the veterinary curriculum, one topic at a time.
            </SectionHead>
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{featured.map((c) => <CourseCard key={c.id} c={c} />)}</div>
          </div>
        </section>
      )}

      {exams.length > 0 && (
        <section className="section on-dark bg-navy text-white/80">
          <div className="container-x">
            <SectionHead eyebrow="Examination preparation" title="Programmes for competitive examinations">Complete preparation pathways for postgraduate entrance and the Civil Services optional.</SectionHead>
            <div className="grid gap-7 xl:grid-cols-2">{exams.map((c) => <ExamCard key={c.id} c={c} />)}</div>
          </div>
        </section>
      )}

      <section className="section bg-white">
        <div className="container-x">
          <SectionHead eyebrow="Why choose TOPICALLY" title="Serious study deserves a serious platform" center />
          <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map((w) => (
              <div key={w.title} className="bg-white p-7 sm:p-8">
                <span className="grid size-12 place-items-center rounded-lg bg-navy text-gold"><w.icon className="size-5.5" strokeWidth={1.6} /></span>
                <h3 className="mt-6 text-xl font-semibold">{w.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <SectionHead eyebrow="Learning methodology" title="Four steps from concept to confidence" center />
          <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="absolute top-8 right-[12%] left-[12%] hidden border-t border-dashed border-gold lg:block" aria-hidden />
            {METHOD.map((m, i) => (
              <li key={m.step} className="relative text-center">
                <span className="relative mx-auto grid size-16 place-items-center rounded-full border-4 border-mist bg-teal text-white shadow-card"><m.icon className="size-6" strokeWidth={1.7} /></span>
                <p className="mt-5 text-xs font-semibold tracking-[0.2em] text-gold-dark">STEP 0{i + 1}</p>
                <h3 className="mt-1.5 text-2xl font-semibold">{m.step}</h3>
                <p className="mx-auto mt-2.5 max-w-64 text-[15px] leading-relaxed text-muted">{m.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow">Lectures and live classes</p>
            <h2 className="h-section">Study on your schedule, clear doubts in real time</h2>
            <div className="mt-9 space-y-7">
              {[
                { icon: MonitorPlay, t: "Recorded video lectures", d: "Watch on your phone or laptop and pick up exactly where you left off." },
                { icon: Radio, t: "Live doubt-clearing sessions", d: "Scheduled live classes on selected programmes, with reminders before each session." },
                { icon: FileText, t: "Downloadable study material", d: "Notes, diagrams and presentations available from your student dashboard." },
              ].map((x) => (
                <div key={x.t} className="flex gap-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-teal-soft text-teal"><x.icon className="size-5.5" strokeWidth={1.7} /></span>
                  <div><h3 className="text-xl font-semibold">{x.t}</h3><p className="mt-1.5 leading-relaxed text-muted">{x.d}</p></div>
                </div>
              ))}
            </div>
          </div>
          <img src="/images/lab.webp" alt={altFor("/images/lab.webp")} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover lg:aspect-[5/5]" />
        </div>
      </section>

      <section className="section on-dark grid-lines bg-navy text-white/80">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionHead eyebrow="MCQ practice and mock tests" title="Measure your preparation before exam day" />
            <div className="grid gap-8 sm:grid-cols-2">
              {TEST_FEATURES.map((f) => (
                <div key={f.title}><f.icon className="size-6 text-gold" strokeWidth={1.6} /><h3 className="mt-4 text-xl font-semibold">{f.title}</h3><p className="mt-2 text-[15px] leading-relaxed text-white/70">{f.text}</p></div>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-white p-7 text-slate shadow-2xl sm:p-9">
            <p className="text-xs font-semibold tracking-[0.18em] text-teal-dark uppercase">{freeTest ? "Free practice test" : "Test series"}</p>
            <h3 className="mt-3 text-2xl font-semibold !text-navy">{freeTest ? freeTest.title : "Practise with every course"}</h3>
            {freeTest ? (
              <>
                <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-lg bg-mist py-4 text-center">
                  {[["Questions", freeTest.n], ["Minutes", freeTest.duration_minutes], ["Marking", `+${freeTest.marks_correct} / −${freeTest.negative_marks}`]].map(([k, v]) => (
                    <div key={k}><dd className="font-serif text-xl font-semibold text-navy">{v}</dd><dt className="mt-1 text-xs text-muted">{k}</dt></div>
                  ))}
                </dl>
                <p className="mt-6 text-[15px] leading-relaxed text-muted">Create a free account to take the test and receive your score with subject-wise analysis.</p>
                <Link href={`/dashboard/tests/${freeTest.id}`} className="btn btn-primary mt-7 w-full">Start free test <ArrowRight className="size-4" /></Link>
              </>
            ) : (
              <>
                <p className="mt-4 leading-relaxed text-muted">Tests open in your dashboard once you enrol in a course.</p>
                <Link href="/courses" className="btn btn-primary mt-7 w-full">Explore Courses</Link>
              </>
            )}
          </div>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="section bg-white">
          <div className="container-x">
            <SectionHead eyebrow="Student voices" title="What our students say" center />
            <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={t.id} className="card flex flex-col p-7">
                  <Quote className="size-7 text-gold" />
                  <blockquote className="mt-4 flex-1 font-serif text-lg leading-relaxed text-navy">{t.quote}</blockquote>
                  <figcaption className="mt-6 border-t border-line pt-4"><p className="font-semibold text-navy">{t.name}</p><p className="text-sm text-muted">{t.context}</p></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {articles.length > 0 && (
        <section className="section">
          <div className="container-x">
            <SectionHead eyebrow="From the journal" title="Articles and study guides" action={<Link href="/articles" className="btn btn-outline">All articles <ArrowRight className="size-4" /></Link>} />
            <div className="grid gap-7 md:grid-cols-3">{articles.map((a) => <ArticleCard key={a.slug} a={a} />)}</div>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="section bg-white">
          <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.8fr]">
            <div>
              <p className="eyebrow">FAQ</p>
              <h2 className="h-section">Frequently asked questions</h2>
              <p className="mt-4 leading-relaxed text-muted">Answers about enrolment, payments, access and support.</p>
              <Link href="/contact#faq" className="link mt-6 inline-flex items-center gap-2">See all questions <ArrowRight className="size-4" /></Link>
            </div>
            <FaqList faqs={faqs} />
          </div>
        </section>
      )}

      <section className="pb-16 sm:pb-24 bg-white">
        <div className="container-x">
          <div className="on-dark grid-lines flex flex-col items-start justify-between gap-8 rounded-2xl bg-slate p-8 text-white/80 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <Headphones className="size-8 text-gold" strokeWidth={1.5} />
              <h2 className="mt-4 text-3xl font-semibold">Need help choosing a course?</h2>
              <p className="mt-3 leading-relaxed">Tell us what you are preparing for and our team will guide you on admissions, courses or technical support.</p>
              {contacts.length > 0 && <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">{contacts.map((c) => <a key={c.label} href={c.href} className="flex items-center gap-2 text-white hover:text-gold"><c.icon className="size-4 text-gold" />{c.value}</a>)}</div>}
            </div>
            <div className="flex flex-wrap gap-3">
              <EnquiryButton courses={options} defaults={defaultsFor(user)} className="btn btn-gold btn-lg"><MessagesSquare className="size-4" />Send Enquiry</EnquiryButton>
              <Link href="/contact" className="btn btn-ghost btn-lg">Contact Support</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function GraduationIcon() { return <BookOpenCheck className="size-5.5" strokeWidth={1.6} />; }
