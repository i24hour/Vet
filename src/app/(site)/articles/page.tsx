import Link from "next/link";
import { ArticleCard } from "@/components/site/parts";
import { Empty, PageHero } from "@/components/ui";
import { db } from "@/lib/db";
import { meta } from "@/lib/seo";

export const metadata = meta("Articles", "Study guides and educational articles on veterinary and animal science.", "/articles");

export default async function Articles({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const all = await db.query("select slug, title, excerpt, category, cover_url, cover_alt, published_at from articles where published order by published_at desc limit 100");
  const cats = [...new Set(all.map((a) => a.category as string))];
  const list = category ? all.filter((a) => a.category === category) : all;
  return (
    <>
      <PageHero eyebrow="Journal" title="Articles and study guides">Practical reading on veterinary and animal science subjects and exam preparation.</PageHero>
      <div className="container-x py-12 sm:py-16">
        {cats.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2">
            {["", ...cats].map((c) => <Link key={c} href={c ? `/articles?category=${encodeURIComponent(c)}` : "/articles"} className={`btn btn-sm ${(category ?? "") === c ? "btn-primary" : "btn-quiet"}`}>{c || "All"}</Link>)}
          </div>
        )}
        {list.length ? <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <ArticleCard key={a.slug} a={a} />)}</div> : <div className="card"><Empty title="No articles yet">New articles will appear here.</Empty></div>}
      </div>
    </>
  );
}
