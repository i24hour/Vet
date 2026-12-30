"use client";

import { ActionForm, Checkbox, Field, FileUpload, Hidden, Select, TextArea } from "@/components/form";
import { toLocalInput } from "@/lib/format";

type CourseOpt = { id: string; title: string };

export function AnnouncementForm({ courses, item }: { courses: CourseOpt[]; item?: { id: string; course_id: string | null; title: string; body: string; important: boolean; published: boolean } }) {
  return (
    <ActionForm action="admin.announcement.save" submit="Save announcement" className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Select label="Course" name="course_id" defaultValue={item?.course_id ?? ""} placeholder="All students" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <Field label="Title" name="title" required defaultValue={item?.title} />
      <TextArea label="Message" name="body" required defaultValue={item?.body} rows={4} />
      <Checkbox label="Important" name="important" defaultChecked={item?.important} />
      <Checkbox label="Published" name="published" defaultChecked={item?.published ?? true} />
      <Checkbox label="Notify students" name="notify" hint="Sends an in-app notice and email to the selected audience." />
    </ActionForm>
  );
}

export function FaqForm({ courses, item }: { courses: CourseOpt[]; item?: { id: string; course_id: string | null; question: string; answer: string; position: number; published: boolean } }) {
  return (
    <ActionForm action="admin.faq.save" submit="Save FAQ" className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Select label="Course" name="course_id" defaultValue={item?.course_id ?? ""} placeholder="Academy-wide" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <Field label="Question" name="question" required defaultValue={item?.question} />
      <TextArea label="Answer" name="answer" required defaultValue={item?.answer} rows={4} />
      <Field label="Position" name="position" type="number" defaultValue={item?.position ?? 0} />
      <Checkbox label="Published" name="published" defaultChecked={item?.published ?? true} />
    </ActionForm>
  );
}

export function BannerForm({ item }: { item?: { id: string; message: string; link_url: string; link_label: string; starts_at: Date | string | null; ends_at: Date | string | null; active: boolean } }) {
  return (
    <ActionForm action="admin.banner.save" submit="Save banner" className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Field label="Message" name="message" required defaultValue={item?.message} />
      <Field label="Link" name="link_url" defaultValue={item?.link_url} hint="Site path such as /courses or an https:// URL." />
      <Field label="Link label" name="link_label" defaultValue={item?.link_label} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" name="starts_at" type="datetime-local" defaultValue={toLocalInput(item?.starts_at)} />
        <Field label="Ends" name="ends_at" type="datetime-local" defaultValue={toLocalInput(item?.ends_at)} />
      </div>
      <Checkbox label="Active" name="active" defaultChecked={item?.active ?? true} />
    </ActionForm>
  );
}

export function CouponForm({ courses, item }: { courses: CourseOpt[]; item?: { id: string; code: string; description: string; kind: string; value: number; course_id: string | null; max_uses: number | null; starts_at: Date | string | null; expires_at: Date | string | null; active: boolean } }) {
  const display = item ? (item.kind === "flat" ? (item.value / 100).toString() : String(item.value)) : "";
  return (
    <ActionForm action="admin.coupon.save" submit="Save coupon" className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Field label="Code" name="code" required defaultValue={item?.code} />
      <Field label="Description" name="description" defaultValue={item?.description} />
      <Select label="Kind" name="kind" defaultValue={item?.kind ?? "percent"} options={[{ value: "percent", label: "Percent" }, { value: "flat", label: "Flat amount (₹)" }]} />
      <Field label="Value" name="value" type="number" min={1} step="any" required defaultValue={display} hint="Percent (1–100), or rupees for a flat discount." />
      <Select label="Course" name="course_id" defaultValue={item?.course_id ?? ""} placeholder="Any course" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <Field label="Max uses" name="max_uses" type="number" defaultValue={item?.max_uses ?? ""} hint="Leave blank for unlimited." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" name="starts_at" type="datetime-local" defaultValue={toLocalInput(item?.starts_at)} />
        <Field label="Expires" name="expires_at" type="datetime-local" defaultValue={toLocalInput(item?.expires_at)} />
      </div>
      <Checkbox label="Active" name="active" defaultChecked={item?.active ?? true} />
    </ActionForm>
  );
}

export function TestimonialForm({ item }: { item?: { id: string; name: string; context: string; quote: string; verified: boolean } }) {
  return (
    <ActionForm action="admin.testimonial.save" submit="Save testimonial" className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Field label="Name" name="name" required defaultValue={item?.name} />
      <Field label="Context" name="context" defaultValue={item?.context} hint="For example, BVSc student or ICAR aspirant." />
      <TextArea label="Quote" name="quote" required defaultValue={item?.quote} rows={4} />
      <Checkbox label="Verified" name="verified" defaultChecked={item?.verified} hint="Only verified testimonials appear on the public site. Saving as verified records you as the verifier." />
    </ActionForm>
  );
}

export function ArticleForm({ item }: { item?: { id: string; slug: string; title: string; excerpt: string; body: string; category: string; author_name: string; cover_url: string; cover_alt: string; meta_description: string; published: boolean } }) {
  return (
    <ActionForm action="admin.article.save" submit="Save article" className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Field label="Title" name="title" required defaultValue={item?.title} />
      <Field label="Slug" name="slug" defaultValue={item?.slug} hint="Leave blank to generate from the title." />
      <Field label="Category" name="category" defaultValue={item?.category ?? "Study Guides"} />
      <Field label="Author" name="author_name" defaultValue={item?.author_name} />
      <TextArea label="Excerpt" name="excerpt" defaultValue={item?.excerpt} rows={2} />
      <TextArea label="Body (Markdown)" name="body" defaultValue={item?.body} rows={12} />
      <FileUpload label="Cover image" name="cover_url" accept="image/jpeg,image/png,image/webp" defaultValue={item?.cover_url} isPublic asUrl />
      <Field label="Cover alt text" name="cover_alt" defaultValue={item?.cover_alt} />
      <TextArea label="Meta description" name="meta_description" defaultValue={item?.meta_description} rows={2} />
      <Checkbox label="Published" name="published" defaultChecked={item?.published} />
    </ActionForm>
  );
}
