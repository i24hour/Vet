import { db } from "./db";
import type { User } from "./auth";
import { AppError } from "./errors";
import { lines } from "./format";
import { audit } from "./monitor";

const union = (a: string, b: string) => {
  const seen = new Set<string>();
  return [...lines(a), ...lines(b)].filter((l) => {
    const k = l.toLowerCase().replace(/[^a-z0-9#]/g, "");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).join("\n");
};
const richer = (a: string, b: string) => (b.length > a.length ? b : a);

/**
 * Consolidates a duplicate course into a surviving one. Every enrolment, order, module, test,
 * live class and enquiry is moved. The duplicate is archived, never deleted.
 */
export async function mergeCourses(actor: User | null, sourceId: string, targetId: string, ip = "") {
  if (sourceId === targetId) throw new AppError("Choose two different courses.");
  return db.tx(async (t) => {
    const rows = await t.query("select * from courses where id in ($1,$2) order by id for update", [sourceId, targetId]);
    const src = rows.find((r) => r.id === sourceId), dst = rows.find((r) => r.id === targetId);
    if (!src || !dst) throw new AppError("Course not found.", 404);
    if (src.merged_into || dst.merged_into) throw new AppError("One of these courses has already been merged.");

    await t.query(
      `update courses set description=$2, objectives=$3, outcomes=$4, syllabus=$5, features=$6, lectures_info=$7, materials_info=$8,
         tests_info=$9, live_info=$10, audience=$11, updated_at=now() where id=$1`,
      [targetId, richer(dst.description, src.description), union(dst.objectives, src.objectives), union(dst.outcomes, src.outcomes),
        union(dst.syllabus, src.syllabus), union(dst.features, src.features), richer(dst.lectures_info, src.lectures_info),
        richer(dst.materials_info, src.materials_info), richer(dst.tests_info, src.tests_info), richer(dst.live_info, src.live_info), richer(dst.audience, src.audience)],
    );

    // Students enrolled in both keep the longer access; the superseded row stays on the archived course.
    await t.query(
      `update enrolments d set
         status = case when d.status = 'active' or s.status = 'active' then 'active' else d.status end,
         expires_at = case when s.status <> 'active' then d.expires_at when d.status <> 'active' then s.expires_at
                           when d.expires_at is null or s.expires_at is null then null else greatest(d.expires_at, s.expires_at) end,
         order_id = coalesce(d.order_id, s.order_id), note = trim(d.note || ' Merged from ' || $3), updated_at = now()
       from enrolments s where s.course_id = $1 and d.course_id = $2 and s.user_id = d.user_id`,
      [sourceId, targetId, src.title],
    );
    const moved = await t.query(
      "update enrolments s set course_id = $2, updated_at = now() where s.course_id = $1 and not exists (select 1 from enrolments d where d.course_id = $2 and d.user_id = s.user_id) returning id",
      [sourceId, targetId],
    );
    await t.query("update enrolments set status = 'revoked', note = trim(note || ' Superseded by merge into ' || $2), updated_at = now() where course_id = $1", [sourceId, dst.title]);
    await t.query("update modules set position = position + 1000 where course_id = $1", [sourceId]);
    for (const table of ["orders", "modules", "resources", "tests", "live_classes", "enquiries", "announcements", "faqs", "coupons"]) {
      await t.query(`update ${table} set course_id = $2 where course_id = $1`, [sourceId, targetId]);
    }
    await t.query("insert into course_faculty select $2, user_id from course_faculty where course_id = $1 on conflict do nothing", [sourceId, targetId]);
    await t.query("update courses set status = 'archived', featured = false, merged_into = $2, updated_at = now() where id = $1", [sourceId, targetId]);
    await t.query("update courses set merged_into = $2 where merged_into = $1", [sourceId, targetId]);
    await audit(actor, "course.merge", "course", targetId, { source: sourceId, source_title: src.title, moved_enrolments: moved.length }, ip, t);
    return { moved: moved.length };
  });
}
