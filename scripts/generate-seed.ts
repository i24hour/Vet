import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { articles } from "./seed-data/articles";
import { courses } from "./seed-data/courses";
import { faqs } from "./seed-data/faqs";
import { joinLines, seedUuid, sqlBool, sqlJson, sqlNumber, sqlString, wordCount } from "./seed-data/ids";
import { lessonsByCourse } from "./seed-data/lessons";
import { tests } from "./seed-data/tests";
import type { CourseSeed, LessonSeed } from "./seed-data/types";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "migrations", "002_seed.sql");

const SUBJECT_SLUGS = [
  "veterinary-anatomy",
  "veterinary-physiology",
  "animal-nutrition",
  "livestock-production-and-management",
  "animal-genetics-and-breeding",
  "veterinary-extension-education",
];

function fail(message: string): never {
  throw new Error(message);
}

function assertShort(label: string, text: string, max: number) {
  if (text.length >= max) fail(`${label} must be under ${max} characters (got ${text.length})`);
}

function assertWordRange(label: string, text: string, min: number, max: number) {
  const n = wordCount(text);
  if (n < min || n > max) fail(`${label} word count ${n} is outside ${min}-${max}`);
}

function validateLesson(courseSlug: string, lesson: LessonSeed, index: number) {
  const label = `${courseSlug} lesson ${index + 1} (${lesson.title})`;
  assertWordRange(label, lesson.body, 200, 300);
  const questions = lesson.practice.split("\n").map((line) => line.trim()).filter(Boolean);
  if (questions.length !== 3) fail(`${label} must have 3 practice questions`);
  if (!lesson.body.includes("## ")) fail(`${label} body must use markdown headings`);
  if (!lesson.body.includes("- ")) fail(`${label} body must use markdown bullets`);
  if (!lesson.body.includes("**")) fail(`${label} body must use bold markdown`);
}

function validateCourse(course: CourseSeed) {
  assertShort(`${course.slug} short_description`, course.shortDescription, 140);
  if (course.objectives.length < 4 || course.objectives.length > 5) {
    fail(`${course.slug} needs 4-5 objectives`);
  }
  if (course.outcomes.length < 4 || course.outcomes.length > 5) {
    fail(`${course.slug} needs 4-5 outcomes`);
  }
  const paragraphs = course.description.split(/\n\n+/).filter(Boolean);
  if (paragraphs.length !== 2) fail(`${course.slug} description must be 2 paragraphs`);
  if (course.modules.length < 3 || course.modules.length > 5) {
    fail(`${course.slug} needs 3-5 modules`);
  }
  for (const mod of course.modules) {
    if (mod.chapters.length < 1 || mod.chapters.length > 3) {
      fail(`${course.slug} module "${mod.title}" needs 1-3 chapters`);
    }
  }
  if (course.category === "Subject Course") {
    if (course.exam !== "BVSc & AH University Exams") fail(`${course.slug} exam mismatch`);
    if (course.language !== "English") fail(`${course.slug} language mismatch`);
    if (course.validityDays !== 180) fail(`${course.slug} validity mismatch`);
    if (!course.syllabusVerified) fail(`${course.slug} should be syllabus_verified`);
    if (course.liveInfo !== "") fail(`${course.slug} live_info must be empty`);
  } else {
    if (course.language !== "English & Hindi") fail(`${course.slug} language mismatch`);
    if (course.validityDays !== 365) fail(`${course.slug} validity mismatch`);
    if (course.syllabusVerified) fail(`${course.slug} should not be syllabus_verified`);
    if (!course.syllabusNote.includes("subject to verification")) {
      fail(`${course.slug} needs a syllabus_note about verification`);
    }
    if (!course.featured) fail(`${course.slug} should be featured`);
  }
}

function validate() {
  if (courses.length !== 8) fail("Expected 8 courses");
  const slugs = new Set(courses.map((c) => c.slug));
  if (slugs.size !== 8) fail("Course slugs must be unique");

  for (const course of courses) validateCourse(course);

  for (const slug of SUBJECT_SLUGS) {
    const lessons = lessonsByCourse[slug];
    if (!lessons || lessons.length !== 2) fail(`${slug} needs 2 lessons`);
    if (!lessons[0].isPreview) fail(`${slug} first lesson must be preview`);
    if (lessons[1].isPreview) fail(`${slug} second lesson must not be preview`);
    lessons.forEach((lesson, i) => validateLesson(slug, lesson, i));
  }

  const subjectTests = tests.filter((t) => t.courseSlug !== null);
  const openTests = tests.filter((t) => t.courseSlug === null);
  if (subjectTests.length !== 6) fail("Expected 6 subject tests");
  if (openTests.length !== 1) fail("Expected 1 open practice test");
  for (const test of subjectTests) {
    if (test.questions.length !== 6) fail(`${test.title} needs 6 questions`);
    if (test.durationMinutes !== 10) fail(`${test.title} must last 10 minutes`);
    if (test.marksCorrect !== 1 || test.negativeMarks !== 0.25) fail(`${test.title} marking mismatch`);
  }
  const sampler = openTests[0];
  if (sampler.title !== "Free Veterinary Science Sampler") fail("Sampler title mismatch");
  if (sampler.questions.length !== 10) fail("Sampler needs 10 questions");
  if (!sampler.shuffleQuestions || !sampler.shuffleOptions) fail("Sampler must shuffle");
  if (sampler.marksCorrect !== 4 || sampler.negativeMarks !== 1) fail("Sampler marking mismatch");

  const usedIndexes = new Set<number>();
  for (const test of tests) {
    for (const q of test.questions) {
      if (q.options.length !== 4) fail(`Question needs 4 options: ${q.prompt}`);
      if (q.correctIndex < 0 || q.correctIndex > 3) fail(`Bad correct index: ${q.prompt}`);
      if (!q.explanation.trim()) fail(`Missing explanation: ${q.prompt}`);
      usedIndexes.add(q.correctIndex);
    }
  }
  if (usedIndexes.size !== 4) fail("Correct indexes should vary across 0-3");

  const generalFaqs = faqs.filter((f) => f.courseSlug === null);
  const courseFaqs = faqs.filter((f) => f.courseSlug !== null);
  if (generalFaqs.length !== 8) fail("Expected 8 general FAQs");
  if (courseFaqs.length !== 8) fail("Expected 1 FAQ per course");

  if (articles.length !== 3) fail("Expected 3 articles");
  for (const article of articles) {
    if (article.authorName !== "TOPICALLY Editorial Team") fail(`${article.slug} author mismatch`);
    assertWordRange(article.slug, article.body, 380, 480);
  }
}

function emit(): string {
  let nextId = 1;
  const id = () => seedUuid(nextId++);
  const courseIds = new Map<string, string>();
  const lines: string[] = [
    "-- TOPICALLY Veterinary & Animal Science Academy: catalogue seed.",
    "-- Generated by scripts/generate-seed.ts. Do not edit by hand.",
    "-- Does not insert users, enrolments, orders, testimonials, live classes or banners.",
    "",
  ];

  for (const course of courses) {
    const courseId = id();
    courseIds.set(course.slug, courseId);
    lines.push(`insert into courses (`);
    lines.push(`  id, slug, title, short_description, description, category, subject, exam, language, audience,`);
    lines.push(`  thumbnail_url, thumbnail_alt, price_paise, price_confirmed, syllabus_verified, validity_days,`);
    lines.push(`  status, featured, sort_order, objectives, outcomes, syllabus, syllabus_note, features,`);
    lines.push(`  lectures_info, materials_info, tests_info, live_info, certificate_enabled, meta_title, meta_description`);
    lines.push(`) values (`);
    lines.push(`  ${sqlString(courseId)}, ${sqlString(course.slug)}, ${sqlString(course.title)},`);
    lines.push(`  ${sqlString(course.shortDescription)}, ${sqlString(course.description)},`);
    lines.push(`  ${sqlString(course.category)}, ${sqlString(course.subject)}, ${sqlString(course.exam)},`);
    lines.push(`  ${sqlString(course.language)}, ${sqlString(course.audience)},`);
    lines.push(`  ${sqlString(course.thumbnailUrl)}, ${sqlString(course.thumbnailAlt)},`);
    lines.push(`  ${sqlNumber(course.pricePaise)}, false, ${sqlBool(course.syllabusVerified)}, ${sqlNumber(course.validityDays)},`);
    lines.push(`  'published', ${sqlBool(course.featured)}, ${sqlNumber(course.sortOrder)},`);
    lines.push(`  ${sqlString(joinLines(course.objectives))}, ${sqlString(joinLines(course.outcomes))},`);
    lines.push(`  ${sqlString(course.syllabus)}, ${sqlString(course.syllabusNote)}, ${sqlString(joinLines(course.features))},`);
    lines.push(`  ${sqlString(course.lecturesInfo)}, ${sqlString(course.materialsInfo)}, ${sqlString(course.testsInfo)},`);
    lines.push(`  ${sqlString(course.liveInfo)}, true, ${sqlString(course.metaTitle)}, ${sqlString(course.metaDescription)}`);
    lines.push(`);`);
    lines.push("");

    const subjectLessons = lessonsByCourse[course.slug] ?? [];
    course.modules.forEach((mod, moduleIndex) => {
      const moduleId = id();
      lines.push(
        `insert into modules (id, course_id, title, description, position) values (${sqlString(moduleId)}, ${sqlString(courseId)}, ${sqlString(mod.title)}, ${sqlString(mod.description)}, ${moduleIndex + 1});`,
      );
      mod.chapters.forEach((chapter, chapterIndex) => {
        const chapterId = id();
        lines.push(
          `insert into chapters (id, module_id, title, position) values (${sqlString(chapterId)}, ${sqlString(moduleId)}, ${sqlString(chapter.title)}, ${chapterIndex + 1});`,
        );
        const attachLessons = moduleIndex === 0 && chapterIndex === 0 ? subjectLessons : [];
        attachLessons.forEach((lesson, lessonIndex) => {
          const lessonId = id();
          lines.push(`insert into lessons (`);
          lines.push(`  id, chapter_id, title, summary, body, video_provider, video_ref, video_low_ref,`);
          lines.push(`  duration_minutes, practice, is_preview, published, position`);
          lines.push(`) values (`);
          lines.push(`  ${sqlString(lessonId)}, ${sqlString(chapterId)}, ${sqlString(lesson.title)}, ${sqlString(lesson.summary)},`);
          lines.push(`  ${sqlString(lesson.body)}, 'none', '', '', 0, ${sqlString(lesson.practice)},`);
          lines.push(`  ${sqlBool(lesson.isPreview)}, true, ${lessonIndex + 1}`);
          lines.push(`);`);
        });
      });
    });
    lines.push("");
  }

  for (const test of tests) {
    const testId = id();
    const courseId = test.courseSlug ? courseIds.get(test.courseSlug) : null;
    if (test.courseSlug && !courseId) fail(`Unknown course slug on test: ${test.courseSlug}`);
    lines.push(`insert into tests (`);
    lines.push(`  id, course_id, title, description, kind, subject, duration_minutes, marks_correct, negative_marks,`);
    lines.push(`  shuffle_questions, shuffle_options, max_attempts, review_mode, published`);
    lines.push(`) values (`);
    lines.push(`  ${sqlString(testId)}, ${courseId ? sqlString(courseId) : "null"}, ${sqlString(test.title)}, ${sqlString(test.description)},`);
    lines.push(`  ${sqlString(test.kind)}, ${sqlString(test.subject)}, ${sqlNumber(test.durationMinutes)},`);
    lines.push(`  ${sqlNumber(test.marksCorrect)}, ${sqlNumber(test.negativeMarks)},`);
    lines.push(`  ${sqlBool(test.shuffleQuestions)}, ${sqlBool(test.shuffleOptions)}, 0, 'immediate', true`);
    lines.push(`);`);
    test.questions.forEach((question, index) => {
      const questionId = id();
      lines.push(`insert into questions (`);
      lines.push(`  id, test_id, prompt, options, correct_index, explanation, subject, position`);
      lines.push(`) values (`);
      lines.push(`  ${sqlString(questionId)}, ${sqlString(testId)}, ${sqlString(question.prompt)}, ${sqlJson(question.options)},`);
      lines.push(`  ${sqlNumber(question.correctIndex)}, ${sqlString(question.explanation)}, ${sqlString(question.subject)}, ${index + 1}`);
      lines.push(`);`);
    });
    lines.push("");
  }

  faqs.forEach((faq, index) => {
    const faqId = id();
    const courseId = faq.courseSlug ? courseIds.get(faq.courseSlug) : null;
    if (faq.courseSlug && !courseId) fail(`Unknown course slug on FAQ: ${faq.courseSlug}`);
    lines.push(
      `insert into faqs (id, course_id, question, answer, position, published) values (${sqlString(faqId)}, ${courseId ? sqlString(courseId) : "null"}, ${sqlString(faq.question)}, ${sqlString(faq.answer)}, ${index + 1}, true);`,
    );
  });
  lines.push("");

  for (const article of articles) {
    const articleId = id();
    lines.push(`insert into articles (`);
    lines.push(`  id, slug, title, excerpt, body, category, author_name, cover_url, cover_alt, meta_description, published, published_at`);
    lines.push(`) values (`);
    lines.push(`  ${sqlString(articleId)}, ${sqlString(article.slug)}, ${sqlString(article.title)}, ${sqlString(article.excerpt)},`);
    lines.push(`  ${sqlString(article.body)}, ${sqlString(article.category)}, ${sqlString(article.authorName)},`);
    lines.push(`  ${sqlString(article.coverUrl)}, ${sqlString(article.coverAlt)}, ${sqlString(article.metaDescription)},`);
    lines.push(`  true, timestamptz '2026-01-15 00:00:00+00'`);
    lines.push(`);`);
  }

  lines.push("");
  return lines.join("\n");
}

validate();
const sql = emit();
writeFileSync(outPath, sql, "utf8");
console.log(`Wrote ${outPath} (${sql.length} bytes)`);
