import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { assertManageCourse, isUuid } from "@/lib/access";
import { AppError, notFoundError } from "@/lib/errors";
import { audit } from "@/lib/monitor";
import { assertAttachable } from "@/lib/storage";
import { bool, id, int, optional, optionalId, optionalUrl, text } from "@/lib/validate";

const dir = z.enum(["up", "down"]);

async function courseOfModule(moduleId: string) {
  const row = await db.one<{ course_id: string }>("select course_id from modules where id = $1", [moduleId]);
  if (!row) throw notFoundError("Module not found.");
  return row.course_id;
}
async function courseOfChapter(chapterId: string) {
  const row = await db.one<{ course_id: string }>(
    "select m.course_id from chapters ch join modules m on m.id = ch.module_id where ch.id = $1",
    [chapterId],
  );
  if (!row) throw notFoundError("Chapter not found.");
  return row.course_id;
}
async function courseOfLesson(lessonId: string) {
  const row = await db.one<{ course_id: string; slug: string }>(
    `select m.course_id, c.slug from lessons l join chapters ch on ch.id = l.chapter_id
     join modules m on m.id = ch.module_id join courses c on c.id = m.course_id where l.id = $1`,
    [lessonId],
  );
  if (!row) throw notFoundError("Lesson not found.");
  return row;
}

const SWAP_SQL = {
  modules: {
    list: "select id, position from modules where course_id = $1 order by position, id",
    set: "update modules set position = $2 where id = $1",
  },
  chapters: {
    list: "select id, position from chapters where module_id = $1 order by position, id",
    set: "update chapters set position = $2 where id = $1",
  },
  lessons: {
    list: "select id, position from lessons where chapter_id = $1 order by position, id",
    set: "update lessons set position = $2 where id = $1",
  },
} as const;

async function swap(table: keyof typeof SWAP_SQL, idValue: string, direction: "up" | "down", scopeId: string) {
  const rows = await db.query<{ id: string; position: number }>(SWAP_SQL[table].list, [scopeId]);
  const i = rows.findIndex((r) => r.id === idValue);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return;
  await db.tx(async (t) => {
    await t.query(SWAP_SQL[table].set, [rows[i].id, rows[j].position]);
    await t.query(SWAP_SQL[table].set, [rows[j].id, rows[i].position]);
  });
}

async function videoFields(user: Parameters<typeof assertAttachable>[0], provider: string, ref: string, low: string) {
  if (provider === "none") return { video_provider: "none", video_ref: "", video_low_ref: "" };
  if (provider === "bunny") {
    if (!ref.trim()) throw new AppError("Enter the Bunny Stream video id.", 400, { video_ref: "Video id is required" });
    return { video_provider: "bunny", video_ref: ref.trim(), video_low_ref: "" };
  }
  if (provider === "file") {
    if (!isUuid(ref)) throw new AppError("Upload an MP4 or WebM file.", 400, { video_ref: "Upload a video" });
    const f = await assertAttachable(user, ref);
    if (!/^video\/(mp4|webm)$/.test(f.mime)) throw new AppError("Lesson video must be MP4 or WebM.");
    let lowRef = "";
    if (low) {
      const lf = await assertAttachable(user, low);
      if (!/^video\/(mp4|webm)$/.test(lf.mime)) throw new AppError("The low-quality file must be MP4 or WebM.");
      lowRef = lf.id;
    }
    return { video_provider: "file", video_ref: f.id, video_low_ref: lowRef };
  }
  throw new AppError("Choose a video source.");
}

export const contentActions: Record<string, Action> = {
  "admin.module.save": action("content", z.object({
    id: optionalId, course_id: id, title: text(160, 1, "Title"), description: optional(2000),
  }), async (i, { user, ip }) => {
    await assertManageCourse(user, i.course_id);
    if (i.id) {
      const existingCourse = await courseOfModule(i.id);
      await assertManageCourse(user, existingCourse);
      if (existingCourse !== i.course_id) throw new AppError("That module does not belong to this course.");
      await db.query("update modules set title = $2, description = $3 where id = $1", [i.id, i.title, i.description]);
      await audit(user, "module.update", "module", i.id, { title: i.title }, ip);
      return { message: "Module saved." };
    }
    const pos = (await db.one<{ n: number }>("select coalesce(max(position), -1) + 1 as n from modules where course_id = $1", [i.course_id]))!.n;
    const row = await db.one<{ id: string }>(
      "insert into modules (course_id, title, description, position) values ($1,$2,$3,$4) returning id",
      [i.course_id, i.title, i.description, pos],
    );
    await audit(user, "module.create", "module", row!.id, { course_id: i.course_id }, ip);
    return { message: "Module added." };
  }),
  "admin.module.delete": action("content", z.object({ id }), async (i, { user, ip }) => {
    const courseId = await courseOfModule(i.id);
    await assertManageCourse(user, courseId);
    await db.query("delete from modules where id = $1", [i.id]);
    await audit(user, "module.delete", "module", i.id, { course_id: courseId }, ip);
    return { message: "Module deleted." };
  }),
  "admin.module.move": action("content", z.object({ id, direction: dir }), async (i, { user, ip }) => {
    const courseId = await courseOfModule(i.id);
    await assertManageCourse(user, courseId);
    await swap("modules", i.id, i.direction, courseId);
    await audit(user, "module.move", "module", i.id, { direction: i.direction }, ip);
    return { message: "Order updated." };
  }),

  "admin.chapter.save": action("content", z.object({
    id: optionalId, module_id: id, title: text(160, 1, "Title"),
  }), async (i, { user, ip }) => {
    const courseId = await courseOfModule(i.module_id);
    await assertManageCourse(user, courseId);
    if (i.id) {
      const chapter = await db.one<{ module_id: string }>("select module_id from chapters where id = $1", [i.id]);
      if (!chapter) throw notFoundError("Chapter not found.");
      const existingCourse = await courseOfModule(chapter.module_id);
      await assertManageCourse(user, existingCourse);
      if (chapter.module_id !== i.module_id) throw new AppError("That chapter does not belong to this module.");
      await db.query("update chapters set title = $2 where id = $1", [i.id, i.title]);
      await audit(user, "chapter.update", "chapter", i.id, { title: i.title }, ip);
      return { message: "Chapter saved." };
    }
    const pos = (await db.one<{ n: number }>("select coalesce(max(position), -1) + 1 as n from chapters where module_id = $1", [i.module_id]))!.n;
    const row = await db.one<{ id: string }>("insert into chapters (module_id, title, position) values ($1,$2,$3) returning id", [i.module_id, i.title, pos]);
    await audit(user, "chapter.create", "chapter", row!.id, { module_id: i.module_id }, ip);
    return { message: "Chapter added." };
  }),
  "admin.chapter.delete": action("content", z.object({ id }), async (i, { user, ip }) => {
    const courseId = await courseOfChapter(i.id);
    await assertManageCourse(user, courseId);
    await db.query("delete from chapters where id = $1", [i.id]);
    await audit(user, "chapter.delete", "chapter", i.id, {}, ip);
    return { message: "Chapter deleted." };
  }),
  "admin.chapter.move": action("content", z.object({ id, direction: dir }), async (i, { user, ip }) => {
    const row = await db.one<{ module_id: string }>("select module_id from chapters where id = $1", [i.id]);
    if (!row) throw notFoundError("Chapter not found.");
    await assertManageCourse(user, await courseOfModule(row.module_id));
    await swap("chapters", i.id, i.direction, row.module_id);
    await audit(user, "chapter.move", "chapter", i.id, { direction: i.direction }, ip);
    return { message: "Order updated." };
  }),

  "admin.lesson.save": action("content", z.object({
    id: optionalId, chapter_id: id, title: text(200, 1, "Title"), summary: optional(500), body: optional(50000),
    practice: optional(20000), duration_minutes: int(0, 600, "Duration"), is_preview: bool, published: bool,
    video_provider: z.enum(["none", "bunny", "file"]).default("none"),
    video_ref: optional(200), video_low_ref: optional(80),
  }), async (i, { user, ip }) => {
    const courseId = await courseOfChapter(i.chapter_id);
    await assertManageCourse(user, courseId);
    const video = await videoFields(user, i.video_provider, i.video_ref, i.video_low_ref);
    if (i.id) {
      const existing = await courseOfLesson(i.id);
      await assertManageCourse(user, existing.course_id);
      if (existing.course_id !== courseId) throw new AppError("That lesson does not belong to this course.");
      await db.query(
        `update lessons set chapter_id=$2, title=$3, summary=$4, body=$5, practice=$6, duration_minutes=$7, is_preview=$8, published=$9,
           video_provider=$10, video_ref=$11, video_low_ref=$12 where id=$1`,
        [i.id, i.chapter_id, i.title, i.summary, i.body, i.practice, i.duration_minutes, i.is_preview, i.published, video.video_provider, video.video_ref, video.video_low_ref],
      );
      await audit(user, "lesson.update", "lesson", i.id, { title: i.title }, ip);
      return { message: "Lesson saved.", redirect: `/admin/courses/${existing.course_id}/lessons/${i.id}` };
    }
    const pos = (await db.one<{ n: number }>("select coalesce(max(position), -1) + 1 as n from lessons where chapter_id = $1", [i.chapter_id]))!.n;
    const row = await db.one<{ id: string }>(
      `insert into lessons (chapter_id, title, summary, body, practice, duration_minutes, is_preview, published, video_provider, video_ref, video_low_ref, position)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
      [i.chapter_id, i.title, i.summary, i.body, i.practice, i.duration_minutes, i.is_preview, i.published, video.video_provider, video.video_ref, video.video_low_ref, pos],
    );
    await audit(user, "lesson.create", "lesson", row!.id, { chapter_id: i.chapter_id }, ip);
    return { message: "Lesson created.", redirect: `/admin/courses/${courseId}/lessons/${row!.id}` };
  }),
  "admin.lesson.delete": action("content", z.object({ id }), async (i, { user, ip }) => {
    const lesson = await courseOfLesson(i.id);
    await assertManageCourse(user, lesson.course_id);
    await db.query("delete from lessons where id = $1", [i.id]);
    await audit(user, "lesson.delete", "lesson", i.id, {}, ip);
    return { message: "Lesson deleted.", redirect: `/admin/courses/${lesson.course_id}/content` };
  }),
  "admin.lesson.move": action("content", z.object({ id, direction: dir }), async (i, { user, ip }) => {
    const lesson = await courseOfLesson(i.id);
    await assertManageCourse(user, lesson.course_id);
    const ch = await db.one<{ chapter_id: string }>("select chapter_id from lessons where id = $1", [i.id]);
    await swap("lessons", i.id, i.direction, ch!.chapter_id);
    await audit(user, "lesson.move", "lesson", i.id, { direction: i.direction }, ip);
    return { message: "Order updated." };
  }),

  "admin.resource.save": action("content", z.object({
    id: optionalId, course_id: id, lesson_id: optionalId, title: text(200, 1, "Title"),
    kind: z.enum(["pdf", "presentation", "image", "reading", "other"]),
    file_id: optionalId, url: optionalUrl, downloadable: bool,
  }), async (i, { user, ip }) => {
    await assertManageCourse(user, i.course_id);
    if (i.lesson_id) {
      const lesson = await courseOfLesson(i.lesson_id);
      if (lesson.course_id !== i.course_id) throw new AppError("That lesson does not belong to this course.");
    }
    let fileId = i.file_id;
    let url = i.url;
    if (i.kind === "reading") {
      if (!url) throw new AppError("Enter an https link for a reading resource.", 400, { url: "Link is required" });
      fileId = null;
    } else {
      if (!fileId) throw new AppError("Upload a file for this resource.", 400, { file_id: "File is required" });
      await assertAttachable(user, fileId);
      url = "";
    }
    if (i.id) {
      const existing = await db.one<{ course_id: string }>("select course_id from resources where id = $1", [i.id]);
      if (!existing) throw notFoundError("Resource not found.");
      await assertManageCourse(user, existing.course_id);
      if (existing.course_id !== i.course_id) throw new AppError("That resource does not belong to this course.");
      const row = await db.one(
        "update resources set title=$2, kind=$3, file_id=$4, url=$5, downloadable=$6, lesson_id=$7 where id=$1 and course_id=$8 returning id",
        [i.id, i.title, i.kind, fileId, url, i.downloadable, i.lesson_id, i.course_id],
      );
      if (!row) throw notFoundError("Resource not found.");
      await audit(user, "resource.update", "resource", i.id, { title: i.title }, ip);
      return { message: "Resource saved." };
    }
    const row = await db.one<{ id: string }>(
      "insert into resources (course_id, lesson_id, title, kind, file_id, url, downloadable) values ($1,$2,$3,$4,$5,$6,$7) returning id",
      [i.course_id, i.lesson_id, i.title, i.kind, fileId, url, i.downloadable],
    );
    await audit(user, "resource.create", "resource", row!.id, { course_id: i.course_id }, ip);
    return { message: "Resource added." };
  }),
  "admin.resource.delete": action("content", z.object({ id }), async (i, { user, ip }) => {
    const row = await db.one<{ course_id: string }>("select course_id from resources where id = $1", [i.id]);
    if (!row) throw notFoundError("Resource not found.");
    await assertManageCourse(user, row.course_id);
    await db.query("delete from resources where id = $1", [i.id]);
    await audit(user, "resource.delete", "resource", i.id, {}, ip);
    return { message: "Resource deleted." };
  }),
};
