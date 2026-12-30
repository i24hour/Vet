import { z } from "zod";
import { canAccessLesson, isUuid, lessonCourse } from "@/lib/access";
import { createSession, login, USER_COLUMNS, type User } from "@/lib/auth";
import { assertWritable, db } from "@/lib/db";
import { AppError, forbidden, notFoundError } from "@/lib/errors";
import { availableTests } from "@/lib/exams";
import { clientIp, errorResponse, requestUser } from "@/lib/http";
import { courseBySlug, listCourses, myCourses, myLiveClasses, outline, type Course } from "@/lib/learning";
import { rateLimit } from "@/lib/monitor";
import { videoSource } from "@/lib/storage";
import { email } from "@/lib/validate";

export const dynamic = "force-dynamic";

function publicCourse(c: Course) {
  return {
    id: c.id, slug: c.slug, title: c.title, short_description: c.short_description, description: c.description,
    category: c.category, subject: c.subject, exam: c.exam, language: c.language, audience: c.audience,
    thumbnail_url: c.thumbnail_url, thumbnail_alt: c.thumbnail_alt, price_paise: c.price_paise, validity_days: c.validity_days,
    featured: c.featured, objectives: c.objectives, outcomes: c.outcomes, syllabus: c.syllabus, certificate_enabled: c.certificate_enabled,
  };
}

function publicUser(u: User) {
  return {
    id: u.id, full_name: u.full_name, email: u.email, mobile: u.mobile, role: u.role, college: u.college,
    qualification: u.qualification, interest: u.interest, email_verified_at: u.email_verified_at,
  };
}

async function requireApiUser(req: Request) {
  const user = await requestUser(req);
  if (!user) throw new AppError("Please log in to continue.", 401);
  return user;
}

export async function POST(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    await assertWritable();
    await rateLimit(`v1:${clientIp(req)}`, 60, 300);
    if (path.length === 2 && path[0] === "auth" && path[1] === "token") {
      const body = z.object({ email, password: z.string().min(1).max(128) }).parse(await req.json().catch(() => ({})));
      const user = await login(body.email, body.password, clientIp(req));
      const token = await createSession(user.id, { ip: clientIp(req), userAgent: req.headers.get("user-agent") ?? "", kind: "api" });
      return Response.json({ token, user: publicUser(user) }, { headers: { "cache-control": "no-store" } });
    }
    throw notFoundError("Unknown API route.");
  } catch (err) {
    return errorResponse(err, "api-v1");
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    await rateLimit(`v1:${clientIp(req)}`, 300, 300);
    const headers = { "cache-control": "no-store" };

    if (path.length === 1 && path[0] === "courses") {
      const courses = await listCourses();
      return Response.json({ courses: courses.map(publicCourse) }, { headers });
    }

    if (path.length === 2 && path[0] === "courses") {
      const course = await courseBySlug(path[1]);
      if (!course || course.status !== "published") throw notFoundError("Course not found.");
      return Response.json({ course: publicCourse(course), outline: await outline(course.id) }, { headers });
    }

    if (path.length === 1 && path[0] === "me") {
      const user = await requireApiUser(req);
      const row = await db.one<User>(`select ${USER_COLUMNS} from users u where u.id = $1`, [user.id]);
      return Response.json({ user: publicUser(row ?? user) }, { headers });
    }

    if (path.length === 2 && path[0] === "me" && path[1] === "courses") {
      const user = await requireApiUser(req);
      return Response.json({ courses: await myCourses(user.id) }, { headers });
    }

    if (path.length === 2 && path[0] === "me" && path[1] === "tests") {
      const user = await requireApiUser(req);
      return Response.json({ tests: await availableTests(user.id) }, { headers });
    }

    if (path.length === 2 && path[0] === "me" && path[1] === "live") {
      const user = await requireApiUser(req);
      const [upcoming, past] = await Promise.all([myLiveClasses(user.id, false), myLiveClasses(user.id, true)]);
      return Response.json({ upcoming, past }, { headers });
    }

    if (path.length === 2 && path[0] === "me" && path[1] === "orders") {
      const user = await requireApiUser(req);
      const orders = await db.query(
        `select id, course_id, course_title, amount_paise, currency, status, receipt_no, refund_status, paid_at, created_at
         from orders where user_id = $1 order by created_at desc`,
        [user.id],
      );
      return Response.json({ orders }, { headers });
    }

    if (path.length === 2 && path[0] === "lessons") {
      if (!isUuid(path[1])) throw notFoundError("Lesson not found.");
      const user = await requestUser(req);
      const access = await lessonCourse(path[1]);
      if (!access) throw notFoundError("Lesson not found.");
      if (!(await canAccessLesson(user, access))) throw forbidden("Enrol in this course to open this lesson.");
      const lesson = await db.one<{
        id: string; title: string; summary: string; body: string; practice: string; duration_minutes: number; is_preview: boolean;
        video_provider: string; video_ref: string; video_low_ref: string;
      }>("select id, title, summary, body, practice, duration_minutes, is_preview, video_provider, video_ref, video_low_ref from lessons where id = $1", [path[1]]);
      if (!lesson) throw notFoundError("Lesson not found.");
      return Response.json({
        lesson: {
          id: lesson.id, title: lesson.title, summary: lesson.summary, body: lesson.body, practice: lesson.practice,
          duration_minutes: lesson.duration_minutes, is_preview: lesson.is_preview,
          video: await videoSource(lesson, user?.id ?? null),
        },
      }, { headers });
    }

    throw notFoundError("Unknown API route.");
  } catch (err) {
    return errorResponse(err, "api-v1");
  }
}
