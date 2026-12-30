import { db } from "@/lib/db";
import { assertLessonAccess, canAccessCourse, isUuid } from "@/lib/access";
import { forbidden, notFoundError } from "@/lib/errors";
import { requestUser } from "@/lib/http";
import { signedFileUrl } from "@/lib/storage";
import { errorPage } from "@/lib/error-page";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = isUuid(id) ? await db.one("select * from resources where id = $1", [id]) : null;
    if (!r) throw notFoundError("Material not found.");
    const user = await requestUser(req);
    if (r.lesson_id) await assertLessonAccess(user, r.lesson_id);
    else if (!(await canAccessCourse(user, r.course_id))) throw forbidden("Enrol in this course to open this material.");
    const download = r.downloadable && new URL(req.url).searchParams.get("download") === "1";
    const to = r.file_id ? await signedFileUrl(r.file_id, user?.id ?? null, { download }) : r.url;
    if (!r.file_id && !/^https:\/\/[^\s]+$/i.test(to)) throw notFoundError("Material not found.");
    return new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });
  } catch (err) { return errorPage(err); }
}
