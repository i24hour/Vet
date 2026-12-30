import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { ArticleForm } from "@/components/admin/marketing-forms";
import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { requireStaff } from "@/lib/session";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("marketing");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const article = await db.one<{ id: string; slug: string; title: string; excerpt: string; body: string; category: string; author_name: string; cover_url: string; cover_alt: string; meta_description: string; published: boolean }>("select * from articles where id = $1", [id]);
  if (!article) notFound();
  return (
    <>
      <PageHeader title={article.title} back={{ href: "/admin/articles", label: "Articles" }} />
      <div className="panel"><ArticleForm item={article} /></div>
    </>
  );
}
