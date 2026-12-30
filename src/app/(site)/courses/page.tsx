import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { CourseCard } from "@/components/site/parts";
import { Empty, PageHero } from "@/components/ui";
import { listCourses } from "@/lib/learning";
import { meta } from "@/lib/seo";

export const metadata = meta("Veterinary & Animal Science Courses", "Browse online courses in veterinary anatomy, physiology, animal nutrition, genetics, livestock management and ICAR and UPSC exam preparation.", "/courses");

const PRICES: Record<string, [string, number, number]> = {
  "under-700": ["Under ₹700", 0, 69999], "700-1000": ["₹700 – ₹1,000", 70000, 100000], "1000-5000": ["₹1,000 – ₹5,000", 100001, 500000], "over-5000": ["Above ₹5,000", 500001, Infinity],
};
type Q = Partial<Record<"q" | "subject" | "exam" | "language" | "category" | "price" | "sort", string>>;

export default async function Courses({ searchParams }: { searchParams: Promise<Q> }) {
  const raw = await searchParams;
  const f = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string" && v)) as Q;
  const all = await listCourses();
  const uniq = (k: "subject" | "exam" | "language" | "category") => [...new Set(all.map((c) => c[k]).filter(Boolean))].sort();
  const term = f.q?.toLowerCase().trim();
  const range = f.price ? PRICES[f.price] : undefined;
  const list = all.filter((c) =>
    (!term || `${c.title} ${c.short_description} ${c.subject} ${c.exam} ${c.syllabus}`.toLowerCase().includes(term)) &&
    (["subject", "exam", "language", "category"] as const).every((k) => !f[k] || c[k] === f[k]) &&
    (!range || (c.price_paise >= range[1] && c.price_paise <= range[2])),
  );
  if (f.sort === "price-asc") list.sort((a, b) => a.price_paise - b.price_paise);
  if (f.sort === "price-desc") list.sort((a, b) => b.price_paise - a.price_paise);
  if (f.sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
  const active = Object.keys(f).some((k) => k !== "sort");

  const sel = (name: keyof Q, label: string, opts: (string | [string, string])[], any = "All") => (
    <div>
      <label htmlFor={`f-${name}`} className="label">{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={f[name] ?? ""} className="input">
        <option value="">{any}</option>
        {opts.map((o) => { const [v, l] = typeof o === "string" ? [o, o] : o; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </div>
  );
  const filters = (
    <div className="space-y-5">
      {sel("category", "Category", uniq("category"))}
      {sel("subject", "Subject", uniq("subject"))}
      {sel("exam", "Examination", uniq("exam"))}
      {sel("language", "Language", uniq("language"))}
      {sel("price", "Price", Object.entries(PRICES).map(([k, v]) => [k, v[0]]))}
      {sel("sort", "Sort by", [["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["title", "Title A–Z"]], "Recommended")}
      <button className="btn btn-primary w-full">Apply filters</button>
      {active && <Link href="/courses" className="link block text-center text-sm">Clear all filters</Link>}
    </div>
  );

  return (
    <>
      <PageHero eyebrow="Course catalogue" title="Courses and programmes">Find the right course for your stage of study or the examination ahead.</PageHero>
      <div className="container-x py-10 sm:py-14">
        <form key={JSON.stringify(f)} action="/courses" className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <div className="flex gap-2 lg:col-start-2">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted" />
              <input name="q" type="search" defaultValue={f.q} placeholder="Search courses or topics" aria-label="Search courses" className="input h-12 pl-11" />
            </div>
            <button className="btn btn-primary h-12">Search</button>
          </div>
          <aside className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <input type="checkbox" id="toggle-filters" className="peer sr-only" defaultChecked={active} />
            <label htmlFor="toggle-filters" className="btn btn-quiet w-full cursor-pointer lg:hidden"><SlidersHorizontal className="size-4" />Filters</label>
            <div className="panel mt-3 hidden peer-checked:block lg:sticky lg:top-24 lg:mt-0 lg:block">
              <h2 className="mb-5 hidden font-sans text-base font-semibold lg:block">Filter courses</h2>
              {filters}
            </div>
          </aside>
          <div className="lg:col-start-2">
            <p className="mb-5 text-sm text-muted" role="status">{list.length} {list.length === 1 ? "course" : "courses"} found</p>
            {list.length ? (
              <div className="grid gap-7 sm:grid-cols-2 xl:grid-cols-3">{list.map((c, i) => <CourseCard key={c.id} c={c} priority={i < 3} />)}</div>
            ) : (
              <div className="card"><Empty title="No courses match your search" icon={Search} action={<Link href="/courses" className="btn btn-outline">Clear filters</Link>}>Try a different keyword or remove a filter.</Empty></div>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
