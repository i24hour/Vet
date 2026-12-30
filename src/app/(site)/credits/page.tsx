import credits from "@/content/image-credits.json";
import { PageHero } from "@/components/ui";
import { meta } from "@/lib/seo";

export const metadata = meta("Image Credits", "Credits and licences for photographs used on this website.", "/credits");

export default function Credits() {
  return (
    <>
      <PageHero title="Image credits">Photographs are used for illustration and do not depict TOPICALLY staff or students. Images have been cropped and resized.</PageHero>
      <div className="container-x max-w-4xl py-12">
        <ul className="card divide-y divide-line">
          {(credits as { file: string; alt: string; title: string; author: string; license: string; source: string }[]).map((c) => (
            <li key={c.file} className="flex items-center gap-4 p-4 text-sm">
              <img src={c.file} alt={c.alt} loading="lazy" className="h-14 w-20 shrink-0 rounded object-cover" />
              <div className="min-w-0"><a href={c.source} className="link break-words" target="_blank" rel="noopener noreferrer">{c.title}</a><p className="text-muted">{c.author} · {c.license}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
