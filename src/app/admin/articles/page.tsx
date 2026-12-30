import Link from "next/link";
import { ActionButton } from "@/components/form";
import { Empty, PageHeader, Status } from "@/components/ui";
import { TableCard } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export default async function ArticlesPage() {
  await requireStaff("marketing");
  const rows = await db.query("select * from articles order by updated_at desc");
  return (
    <>
      <PageHeader title="Articles" actions={<Link href="/admin/articles/new" className="btn btn-primary">New article</Link>} />
      {rows.length === 0 ? <div className="card"><Empty title="No articles">Write a study guide or academy update.</Empty></div> : (
        <TableCard>
          <table className="table">
            <thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Updated</th><th></th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/admin/articles/${a.id}`} className="font-medium text-navy hover:text-teal-dark">{a.title}</Link><p className="text-xs text-muted">{a.slug}</p></td>
                  <td>{a.category}</td>
                  <td><Status value={a.published ? "published" : "draft"} /></td>
                  <td>{date(a.updated_at)}</td>
                  <td className="text-right"><ActionButton action="admin.article.delete" data={{ id: a.id }} className="btn btn-danger-quiet btn-sm" confirm="Delete this article?">Delete</ActionButton></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </>
  );
}
