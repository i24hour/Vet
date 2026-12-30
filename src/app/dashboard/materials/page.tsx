import { Empty, PageHeader, Badge } from "@/components/ui";
import { label } from "@/lib/format";
import { myResources } from "@/lib/learning";
import { requireUser } from "@/lib/session";

export default async function MaterialsPage() {
  const user = await requireUser("/dashboard/materials");
  const rows = await myResources(user.id) as { id: string; title: string; kind: string; downloadable: boolean; lesson_id: string | null; course_title: string; slug: string; lesson_title: string | null }[];

  return (
    <div>
      <PageHeader title="Study material" description="Notes, presentations and reading for the courses you are enrolled in." />
      {rows.length ? (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Title</th><th>Course</th><th>Type</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <p className="font-medium text-navy">{r.title}</p>
                    {r.lesson_title && <p className="text-xs text-muted">{r.lesson_title}</p>}
                  </td>
                  <td>{r.course_title}</td>
                  <td><Badge>{label(r.kind)}</Badge></td>
                  <td className="whitespace-nowrap">
                    <a href={`/api/resources/${r.id}`} className="link text-sm" target="_blank" rel="noopener noreferrer">Open</a>
                    {r.downloadable && <> · <a href={`/api/resources/${r.id}?download=1`} className="link text-sm">Download</a></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card"><Empty title="No study material yet">Materials appear here when they are added to a course you can access.</Empty></div>
      )}
    </div>
  );
}
