import { PageHeader } from "@/components/ui";
import { ArticleForm } from "@/components/admin/marketing-forms";
import { requireStaff } from "@/lib/session";

export default async function NewArticlePage() {
  await requireStaff("marketing");
  return (
    <>
      <PageHeader title="New article" back={{ href: "/admin/articles", label: "Articles" }} />
      <div className="panel"><ArticleForm /></div>
    </>
  );
}
