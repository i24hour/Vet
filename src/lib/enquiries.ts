import { z } from "zod";
import { db } from "./db";
import type { User } from "./auth";
import { AppError } from "./errors";
import { label } from "./format";
import { audit, rateLimit } from "./monitor";
import { notifyAdmins, notifyUser, queueEmail } from "./notify";
import { email, mobile, optional, optionalId, text } from "./validate";

export const ENQUIRY_STATUSES = ["new", "contacted", "follow_up", "converted", "closed"] as const;
export const ENQUIRY_KINDS = ["course", "admission", "contact", "technical", "payment", "other"] as const;

export const enquirySchema = z.object({
  kind: z.enum(ENQUIRY_KINDS).default("course"),
  name: text(120, 2, "Name"),
  mobile,
  email,
  college: optional(160),
  qualification: optional(100),
  course_id: optionalId,
  course_interest: optional(160),
  message: text(3000, 5, "Message"),
  contact_method: z.enum(["phone", "whatsapp", "email"]).default("phone"),
  website: optional(200), // honeypot
  elapsed: z.coerce.number().optional(),
});

export async function submitEnquiry(input: z.infer<typeof enquirySchema>, user: User | null, ip: string) {
  if (input.website) throw new AppError("We could not submit this form. Please try again.");
  if (input.elapsed !== undefined && input.elapsed < 1500 && !process.env.VITEST) throw new AppError("That was quick. Please review your details and submit again.");
  await rateLimit(`enq:ip:${ip}`, 8, 3600);
  await rateLimit(`enq:who:${input.mobile}`, 5, 3600);
  if ((input.message.match(/https?:\/\//g) ?? []).length > 3) throw new AppError("Please remove extra links from your message.", 400, { message: "Too many links" });

  return db.tx(async (t) => {
    const course = input.course_id ? await t.one<{ id: string; title: string }>("select id, title from courses where id = $1", [input.course_id]) : null;
    const interest = course?.title ?? input.course_interest;
    const row = (await t.one<{ id: string; ref_no: string }>(
      `insert into enquiries (kind, user_id, course_id, course_interest, name, mobile, email, college, qualification, message, contact_method)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id, ref_no`,
      [input.kind, user?.id ?? null, course?.id ?? null, interest, input.name, input.mobile, input.email, input.college, input.qualification, input.message, input.contact_method],
    ))!;
    const support = ["technical", "payment", "other"].includes(input.kind);
    await notifyAdmins({
      event: support ? "admin_support" : "admin_enquiry",
      subject: `${support ? "New support request" : "New enquiry"} ${row.ref_no}${interest ? `: ${interest}` : ""}`,
      body: [`Name: ${input.name}`, `Mobile: ${input.mobile}`, `Email: ${input.email}`, `Type: ${label(input.kind)}`, `Course: ${interest || "—"}`,
        `College: ${input.college || "—"}`, `Qualification: ${input.qualification || "—"}`, `Preferred contact: ${label(input.contact_method)}`, "", input.message].join("\n"),
      link: `/admin/enquiries/${row.id}`, cta: "Open enquiry",
    }, t);
    // The acknowledgement never echoes free text, so the form cannot be used to relay spam.
    const ack = {
      event: "enquiry_received" as const, subject: `We received your enquiry (${row.ref_no})`,
      body: `Thank you for contacting TOPICALLY Veterinary & Animal Science Academy${course ? ` about ${course.title}` : ""}.\n\nYour reference number is ${row.ref_no}. Our team will get back to you soon.`,
      link: user ? "/dashboard/support" : "/courses", cta: user ? "View your enquiries" : "Browse courses",
    };
    if (user && user.email === input.email) await notifyUser(user.id, ack, t);
    else await queueEmail(input.email, ack, t);
    return row;
  });
}

export async function addEnquiryNote(admin: User, enquiryId: string, body: string, reply: boolean, ip = "") {
  await db.tx(async (t) => {
    const e = await t.one("select * from enquiries where id = $1", [enquiryId]);
    if (!e) throw new AppError("Enquiry not found.", 404);
    await t.query("insert into enquiry_notes (enquiry_id, author_id, body, is_reply) values ($1,$2,$3,$4)", [enquiryId, admin.id, body, reply]);
    await t.query("update enquiries set updated_at = now(), status = case when $2 and status = 'new' then 'contacted' else status end where id = $1", [enquiryId, reply]);
    if (reply) {
      const m = { event: "enquiry_reply" as const, subject: `Reply to your enquiry ${e.ref_no}`, body: `Dear ${e.name},\n\n${body}`, link: e.user_id ? "/dashboard/support" : undefined, cta: "View" };
      if (e.user_id) await notifyUser(e.user_id, m, t);
      else await queueEmail(e.email, m, t);
    }
    await audit(admin, reply ? "enquiry.reply" : "enquiry.note", "enquiry", enquiryId, {}, ip, t);
  });
}
