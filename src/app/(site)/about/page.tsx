import Link from "next/link";
import { ArrowRight, BookOpen, Eye, Scale, Sprout } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { PageHero, SectionHead } from "@/components/ui";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata = meta("About Us", "TOPICALLY Veterinary & Animal Science Academy offers structured online education for veterinary students, graduates and competitive exam aspirants.", "/about");

const WHO = [
  "BVSc & AH students", "Veterinary graduates", "Veterinary postgraduate aspirants", "ICAR AIEEA PG Animal Science aspirants",
  "UPSC Animal Husbandry and Veterinary Science optional aspirants", "Animal science and livestock-related students", "Students preparing for veterinary academic and competitive examinations",
];
const VALUES = [
  { icon: BookOpen, t: "Academic rigour", d: "Content is organised around recognised curricula and official examination syllabi." },
  { icon: Eye, t: "Clarity", d: "Each topic is taught in a logical order, with objectives and outcomes stated up front." },
  { icon: Scale, t: "Integrity", d: "We publish only information we can stand behind, from fees to student feedback." },
  { icon: Sprout, t: "Steady growth", d: "Regular practice and honest feedback help students improve one topic at a time." },
];

export default async function About() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="About us" title="Education built for the veterinary profession">Learn. Practise. Prepare. Excel.</PageHero>
      <section className="section bg-white">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow">Who we are</p>
            <h2 className="h-section mb-6">TOPICALLY Veterinary &amp; Animal Science Academy</h2>
            <Markdown text={s.about || `${s.intro}\n\nVeterinary science is broad and demanding. Students often move between scattered notes, lectures and question banks. TOPICALLY brings that work into a single, orderly path: learn a topic, practise it, prepare with timed tests and track what improves.\n\nOur courses cover the foundational subjects of the veterinary curriculum as well as preparation for postgraduate entrance and the Civil Services optional in Animal Husbandry and Veterinary Science.`} />
          </div>
          <img src="/images/about.webp" alt="Veterinary professional examining an animal" className="aspect-[4/3] w-full rounded-xl object-cover" />
        </div>
      </section>
      <section className="section">
        <div className="container-x">
          <SectionHead eyebrow="Our principles" title="What guides our teaching" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => <div key={v.t} className="panel"><v.icon className="size-7 text-teal" strokeWidth={1.5} /><h3 className="mt-5 text-xl font-semibold">{v.t}</h3><p className="mt-2.5 text-[15px] leading-relaxed text-muted">{v.d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="section on-dark bg-navy text-white/80">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Who we serve</p>
            <h2 className="h-section">For every stage of a veterinary career</h2>
            <p className="mt-5 max-w-md leading-relaxed">Whether you are starting your degree or preparing for a national examination, you will find a structured place to begin.</p>
            <Link href="/courses" className="btn btn-gold mt-8">Explore Courses <ArrowRight className="size-4" /></Link>
          </div>
          <ol className="divide-y divide-white/10 border-y border-white/10">
            {WHO.map((w, i) => <li key={w} className="flex gap-5 py-4"><span className="font-serif text-gold">0{i + 1}</span><span className="text-white">{w}</span></li>)}
          </ol>
        </div>
      </section>
    </>
  );
}
