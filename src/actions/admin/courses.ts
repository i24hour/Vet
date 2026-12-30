import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { AppError, notFoundError } from "@/lib/errors";
import { mergeCourses } from "@/lib/merge";
import { audit } from "@/lib/monitor";
import { uniqueSlug } from "@/lib/admin/slug";
import { slugify } from "@/lib/format";
import { bool, id, int, optional, optionalId, rupeesToPaise, text } from "@/lib/validate";

const validity = z.union([z.literal(""), z.null(), int(1, 36500, "Validity")]).optional().transform((v) => (v === "" || v == null ? null : v));

const courseSchema = z.object({
  id: optionalId,
  title: text(160, 3, "Title"),
  slug: optional(80),
  short_description: optional(300),
  description: optional(20000),
  category: optional(80),
  subject: optional(80),
  exam: optional(80),
  language: optional(40),
  audience: optional(300),
  thumbnail_url: optional(500),
  thumbnail_alt: optional(160),
  price_rupees: rupeesToPaise,
  price_confirmed: bool,
  syllabus_verified: bool,
  validity_days: validity,
  featured: bool,
  sort_order: int(0, 10000, "Sort order"),
  objectives: optional(8000),
  outcomes: optional(8000),
  syllabus: optional(20000),
  syllabus_note: optional(2000),
  features: optional(4000),
  lectures_info: optional(2000),
  materials_info: optional(2000),
  tests_info: optional(2000),
  live_info: optional(2000),
  certificate_enabled: bool,
  meta_title: optional(160),
  meta_description: optional(300),
});

async function loadCourse(courseId: string) {
  const course = await db.one("select * from courses where id = $1", [courseId]);
  if (!course) throw notFoundError("Course not found.");
  return course;
}

export const courseActions: Record<string, Action> = {
  "admin.course.save": action("courses", courseSchema, async (i, { user, ip }) => {
    const requested = i.slug ? slugify(i.slug) : "";
    if (i.slug && !requested) throw new AppError("Enter a slug using letters, numbers or hyphens.");
    const slug = requested || await uniqueSlug("courses", i.title, i.id);
    const thumb = i.thumbnail_url || "/images/fallback.webp";
    const fields = [
      slug, i.title, i.short_description, i.description, i.category || "Subject Course", i.subject, i.exam,
      i.language || "English", i.audience, thumb, i.thumbnail_alt, i.price_rupees, i.price_confirmed, i.syllabus_verified,
      i.validity_days, i.featured, i.sort_order, i.objectives, i.outcomes, i.syllabus, i.syllabus_note, i.features,
      i.lectures_info, i.materials_info, i.tests_info, i.live_info, i.certificate_enabled, i.meta_title, i.meta_description,
    ];
    if (i.id) {
      const existing = await loadCourse(i.id);
      if (existing.merged_into) throw new AppError("This course was merged and cannot be edited.");
      await db.query(
        `update courses set slug=$2, title=$3, short_description=$4, description=$5, category=$6, subject=$7, exam=$8, language=$9,
           audience=$10, thumbnail_url=$11, thumbnail_alt=$12, price_paise=$13, price_confirmed=$14, syllabus_verified=$15,
           validity_days=$16, featured=$17, sort_order=$18, objectives=$19, outcomes=$20, syllabus=$21, syllabus_note=$22,
           features=$23, lectures_info=$24, materials_info=$25, tests_info=$26, live_info=$27, certificate_enabled=$28,
           meta_title=$29, meta_description=$30, updated_at=now() where id=$1`,
        [i.id, ...fields],
      );
      await audit(user, "course.update", "course", i.id, { title: i.title }, ip);
      return { message: "Course saved.", redirect: `/admin/courses/${i.id}` };
    }
    const row = await db.one<{ id: string }>(
      `insert into courses (slug, title, short_description, description, category, subject, exam, language, audience, thumbnail_url,
         thumbnail_alt, price_paise, price_confirmed, syllabus_verified, validity_days, featured, sort_order, objectives, outcomes,
         syllabus, syllabus_note, features, lectures_info, materials_info, tests_info, live_info, certificate_enabled, meta_title, meta_description)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29) returning id`,
      fields,
    );
    await audit(user, "course.create", "course", row!.id, { title: i.title }, ip);
    return { message: "Course created.", redirect: `/admin/courses/${row!.id}` };
  }),

  "admin.course.publish": action("courses", z.object({ id }), async (i, { user, ip }) => {
    const c = await loadCourse(i.id);
    if (c.merged_into) throw new AppError("A merged course cannot be published.");
    await db.query("update courses set status = 'published', updated_at = now() where id = $1", [i.id]);
    await audit(user, "course.publish", "course", i.id, {}, ip);
    return { message: "Course published." };
  }),
  "admin.course.unpublish": action("courses", z.object({ id }), async (i, { user, ip }) => {
    await loadCourse(i.id);
    await db.query("update courses set status = 'draft', featured = false, updated_at = now() where id = $1", [i.id]);
    await audit(user, "course.unpublish", "course", i.id, {}, ip);
    return { message: "Course unpublished." };
  }),
  "admin.course.archive": action("courses", z.object({ id }), async (i, { user, ip }) => {
    await loadCourse(i.id);
    await db.query("update courses set status = 'archived', featured = false, updated_at = now() where id = $1", [i.id]);
    await audit(user, "course.archive", "course", i.id, {}, ip);
    return { message: "Course archived." };
  }),
  "admin.course.delete": action("courses", z.object({ id }), async (i, { user, ip }) => {
    await loadCourse(i.id);
    const used = await db.one(
      "select (select count(*) from enrolments where course_id = $1) + (select count(*) from orders where course_id = $1) as n",
      [i.id],
    );
    if (Number(used?.n) > 0) throw new AppError("This course has enrolments or orders. Archive it instead of deleting.");
    await db.query("delete from courses where id = $1", [i.id]);
    await audit(user, "course.delete", "course", i.id, {}, ip);
    return { message: "Course deleted.", redirect: "/admin/courses" };
  }),
  "admin.course.openEnrolment": action("courses", z.object({ id }), async (i, { user, ip }) => {
    const c = await loadCourse(i.id);
    if (c.status !== "published") throw new AppError("Publish the course before opening enrolment.");
    await db.query("update courses set price_confirmed = true, syllabus_verified = true, updated_at = now() where id = $1", [i.id]);
    await audit(user, "course.open_enrolment", "course", i.id, {}, ip);
    return { message: "Price confirmed and syllabus marked verified. Enrolment is open if the course is published." };
  }),
  "admin.course.merge": action("courses", z.object({ source_id: id, target_id: id }), async (i, { user, ip }) => {
    const r = await mergeCourses(user, i.source_id, i.target_id, ip);
    return { message: `Courses merged. ${r.moved} enrolment${r.moved === 1 ? "" : "s"} moved.`, redirect: `/admin/courses/${i.target_id}` };
  }),
  "admin.course.faculty": action("courses", z.object({ id, faculty_ids: z.array(id).optional().default([]) }), async (i, { user, ip }) => {
    await loadCourse(i.id);
    const ids = [...new Set(i.faculty_ids)];
    if (ids.length) {
      const found = await db.query("select id from users where id = any($1::uuid[]) and role = 'faculty' and status = 'active'", [ids]);
      if (found.length !== ids.length) throw new AppError("Choose active faculty accounts only.");
    }
    await db.tx(async (t) => {
      await t.query("delete from course_faculty where course_id = $1", [i.id]);
      for (const uid of ids) await t.query("insert into course_faculty (course_id, user_id) values ($1,$2)", [i.id, uid]);
    });
    await audit(user, "course.faculty", "course", i.id, { faculty_ids: ids }, ip);
    return { message: "Faculty assignments saved." };
  }),
};
