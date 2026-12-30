import { z } from "zod";
import { action, type Action } from "../define";
import { db } from "@/lib/db";
import { AppError, notFoundError } from "@/lib/errors";
import { audit } from "@/lib/monitor";
import { notifyCourse } from "@/lib/notify";
import { uniqueSlug } from "@/lib/admin/slug";
import { slugify } from "@/lib/format";
import { bool, id, int, linkOrPath, optional, optionalDate, optionalId, rupeesToPaise, text } from "@/lib/validate";

export const marketingActions: Record<string, Action> = {
  "admin.announcement.save": action("marketing", z.object({
    id: optionalId, course_id: optionalId, title: text(200, 2, "Title"), body: text(8000, 2, "Message"),
    important: bool, published: bool, notify: bool,
  }), async (i, { user, ip }) => {
    let rowId = i.id;
    if (i.id) {
      const row = await db.one("update announcements set course_id=$2, title=$3, body=$4, important=$5, published=$6 where id=$1 returning id", [i.id, i.course_id, i.title, i.body, i.important, i.published]);
      if (!row) throw notFoundError("Announcement not found.");
    } else {
      rowId = (await db.one<{ id: string }>(
        "insert into announcements (course_id, title, body, important, published) values ($1,$2,$3,$4,$5) returning id",
        [i.course_id, i.title, i.body, i.important, i.published],
      ))!.id;
    }
    if (i.notify && i.published) {
      await notifyCourse(i.course_id, { event: "announcement", subject: i.title, body: i.body, link: "/dashboard", cta: "Open dashboard" });
      await db.query("update announcements set notified_at = now() where id = $1", [rowId]);
    }
    await audit(user, i.id ? "announcement.update" : "announcement.create", "announcement", rowId!, { notify: i.notify }, ip);
    return { message: "Announcement saved." };
  }),
  "admin.announcement.delete": action("marketing", z.object({ id }), async (i, { user, ip }) => {
    await db.query("delete from announcements where id = $1", [i.id]);
    await audit(user, "announcement.delete", "announcement", i.id, {}, ip);
    return { message: "Announcement deleted." };
  }),

  "admin.faq.save": action("marketing", z.object({
    id: optionalId, course_id: optionalId, question: text(300, 3, "Question"), answer: text(4000, 3, "Answer"),
    position: int(0, 10000, "Position"), published: bool,
  }), async (i, { user, ip }) => {
    if (i.id) {
      const row = await db.one("update faqs set course_id=$2, question=$3, answer=$4, position=$5, published=$6 where id=$1 returning id", [i.id, i.course_id, i.question, i.answer, i.position, i.published]);
      if (!row) throw notFoundError("FAQ not found.");
      await audit(user, "faq.update", "faq", i.id, {}, ip);
    } else {
      const row = await db.one<{ id: string }>(
        "insert into faqs (course_id, question, answer, position, published) values ($1,$2,$3,$4,$5) returning id",
        [i.course_id, i.question, i.answer, i.position, i.published],
      );
      await audit(user, "faq.create", "faq", row!.id, {}, ip);
    }
    return { message: "FAQ saved." };
  }),
  "admin.faq.delete": action("marketing", z.object({ id }), async (i, { user, ip }) => {
    await db.query("delete from faqs where id = $1", [i.id]);
    await audit(user, "faq.delete", "faq", i.id, {}, ip);
    return { message: "FAQ deleted." };
  }),

  "admin.banner.save": action("marketing", z.object({
    id: optionalId, message: text(300, 3, "Message"), link_url: linkOrPath, link_label: optional(40),
    starts_at: optionalDate, ends_at: optionalDate, active: bool,
  }), async (i, { user, ip }) => {
    if (i.id) {
      const row = await db.one("update banners set message=$2, link_url=$3, link_label=$4, starts_at=$5, ends_at=$6, active=$7 where id=$1 returning id", [i.id, i.message, i.link_url, i.link_label, i.starts_at, i.ends_at, i.active]);
      if (!row) throw notFoundError("Banner not found.");
      await audit(user, "banner.update", "banner", i.id, {}, ip);
    } else {
      const row = await db.one<{ id: string }>(
        "insert into banners (message, link_url, link_label, starts_at, ends_at, active) values ($1,$2,$3,$4,$5,$6) returning id",
        [i.message, i.link_url, i.link_label, i.starts_at, i.ends_at, i.active],
      );
      await audit(user, "banner.create", "banner", row!.id, {}, ip);
    }
    return { message: "Banner saved." };
  }),
  "admin.banner.delete": action("marketing", z.object({ id }), async (i, { user, ip }) => {
    await db.query("delete from banners where id = $1", [i.id]);
    await audit(user, "banner.delete", "banner", i.id, {}, ip);
    return { message: "Banner deleted." };
  }),

  "admin.coupon.save": action("marketing", z.object({
    id: optionalId, code: text(40, 2, "Code").transform((v) => v.toUpperCase()), description: optional(200),
    kind: z.enum(["percent", "flat"]), value: z.union([z.number(), z.string()]),
    course_id: optionalId, max_uses: z.union([z.literal(""), z.null(), int(1, 100000, "Max uses")]).optional().transform((v) => (v === "" || v == null ? null : v)),
    starts_at: optionalDate, expires_at: optionalDate, active: bool,
  }), async (i, { user, ip }) => {
    const value = i.kind === "percent" ? Math.round(Number(i.value)) : rupeesToPaise.parse(i.value);
    if (i.kind === "percent" && !(value >= 1 && value <= 100)) throw new AppError("Percent must be between 1 and 100.", 400, { value: "Enter 1–100" });
    if (i.kind === "flat" && value < 1) throw new AppError("Enter a discount amount.", 400, { value: "Amount is required" });
    if (i.starts_at && i.expires_at && i.expires_at <= i.starts_at) throw new AppError("The expiry must be after the start.", 400, { expires_at: "Choose a later time" });
    if (i.id) {
      const row = await db.one(
        `update coupons set code=$2, description=$3, kind=$4, value=$5, course_id=$6, max_uses=$7, starts_at=$8, expires_at=$9, active=$10 where id=$1 returning id`,
        [i.id, i.code, i.description, i.kind, value, i.course_id, i.max_uses, i.starts_at, i.expires_at, i.active],
      );
      if (!row) throw notFoundError("Coupon not found.");
      await audit(user, "coupon.update", "coupon", i.id, { code: i.code }, ip);
    } else {
      const row = await db.one<{ id: string }>(
        `insert into coupons (code, description, kind, value, course_id, max_uses, starts_at, expires_at, active)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
        [i.code, i.description, i.kind, value, i.course_id, i.max_uses, i.starts_at, i.expires_at, i.active],
      );
      await audit(user, "coupon.create", "coupon", row!.id, { code: i.code }, ip);
    }
    return { message: "Coupon saved." };
  }),
  "admin.coupon.delete": action("marketing", z.object({ id }), async (i, { user, ip }) => {
    await db.query("delete from coupons where id = $1", [i.id]);
    await audit(user, "coupon.delete", "coupon", i.id, {}, ip);
    return { message: "Coupon deleted." };
  }),

  "admin.testimonial.save": action("marketing", z.object({
    id: optionalId, name: text(120, 2, "Name"), context: optional(160), quote: text(2000, 8, "Quote"), verified: bool,
  }), async (i, { user, ip }) => {
    const verifiedBy = i.verified ? user.id : null;
    if (i.id) {
      const row = await db.one(
        "update testimonials set name=$2, context=$3, quote=$4, verified=$5, verified_by=$6 where id=$1 returning id",
        [i.id, i.name, i.context, i.quote, i.verified, verifiedBy],
      );
      if (!row) throw notFoundError("Testimonial not found.");
      await audit(user, "testimonial.update", "testimonial", i.id, { verified: i.verified }, ip);
    } else {
      const row = await db.one<{ id: string }>(
        "insert into testimonials (name, context, quote, verified, verified_by) values ($1,$2,$3,$4,$5) returning id",
        [i.name, i.context, i.quote, i.verified, verifiedBy],
      );
      await audit(user, "testimonial.create", "testimonial", row!.id, { verified: i.verified }, ip);
    }
    return { message: "Testimonial saved." };
  }),
  "admin.testimonial.delete": action("marketing", z.object({ id }), async (i, { user, ip }) => {
    await db.query("delete from testimonials where id = $1", [i.id]);
    await audit(user, "testimonial.delete", "testimonial", i.id, {}, ip);
    return { message: "Testimonial deleted." };
  }),

  "admin.article.save": action("marketing", z.object({
    id: optionalId, title: text(200, 3, "Title"), slug: optional(80), excerpt: optional(400), body: optional(50000),
    category: optional(80), author_name: optional(120), cover_url: optional(500), cover_alt: optional(160),
    meta_description: optional(300), published: bool,
  }), async (i, { user, ip }) => {
    const requested = i.slug ? slugify(i.slug) : "";
    if (i.slug && !requested) throw new AppError("Enter a slug using letters, numbers or hyphens.");
    const slug = requested || await uniqueSlug("articles", i.title, i.id);
    if (i.id) {
      const existing = await db.one<{ published: boolean; published_at: Date | null }>("select published, published_at from articles where id = $1", [i.id]);
      if (!existing) throw notFoundError("Article not found.");
      await db.query(
        `update articles set slug=$2, title=$3, excerpt=$4, body=$5, category=$6, author_name=$7, cover_url=$8, cover_alt=$9,
           meta_description=$10, published=$11, published_at = case when $11 and published_at is null then now() when not $11 then null else published_at end,
           updated_at=now() where id=$1`,
        [i.id, slug, i.title, i.excerpt, i.body, i.category || "Study Guides", i.author_name, i.cover_url, i.cover_alt, i.meta_description, i.published],
      );
      await audit(user, "article.update", "article", i.id, { published: i.published }, ip);
      return { message: "Article saved.", redirect: "/admin/articles" };
    }
    const row = await db.one<{ id: string }>(
      `insert into articles (slug, title, excerpt, body, category, author_name, cover_url, cover_alt, meta_description, published, published_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, case when $10 then now() end) returning id`,
      [slug, i.title, i.excerpt, i.body, i.category || "Study Guides", i.author_name, i.cover_url, i.cover_alt, i.meta_description, i.published],
    );
    await audit(user, "article.create", "article", row!.id, { published: i.published }, ip);
    return { message: "Article saved.", redirect: "/admin/articles" };
  }),
  "admin.article.delete": action("marketing", z.object({ id }), async (i, { user, ip }) => {
    await db.query("delete from articles where id = $1", [i.id]);
    await audit(user, "article.delete", "article", i.id, {}, ip);
    return { message: "Article deleted." };
  }),
};
