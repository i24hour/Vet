import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { JsonLd } from "@/components/site/parts";
import { PageHero } from "@/components/ui";
import { BRAND } from "@/lib/config";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { meta } from "@/lib/seo";

type P = { params: Promise<{ slug: string }> };
const get = async (p: P["params"]) => db.one("select * from articles where slug = $1 and published", [(await p).slug]);

export async function generateMetadata({ params }: P) {
  const a = await get(params);
  return a ? meta(a.title, a.meta_description || a.excerpt, `/articles/${a.slug}`, a.cover_url || undefined) : { title: "Article not found" };
}

export default async function Article({ params }: P) {
  const a = await get(params);
  if (!a) notFound();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: a.title, datePublished: a.published_at, dateModified: a.updated_at, publisher: { "@type": "Organization", name: BRAND } }} />
      <PageHero eyebrow={a.category} title={a.title}><p className="text-base text-white/65">{a.author_name && `${a.author_name} · `}{date(a.published_at)}</p></PageHero>
      <article className="container-x max-w-3xl py-12 sm:py-16">
        {a.cover_url && <img src={a.cover_url} alt={a.cover_alt || a.title} className="mb-10 aspect-[16/9] w-full rounded-xl object-cover" />}
        <Markdown text={a.body} className="!text-[17px]" />
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          <Link href="/articles" className="link">← All articles</Link>
          <Link href="/courses" className="btn btn-primary">Explore Courses</Link>
        </div>
      </article>
    </>
  );
}
