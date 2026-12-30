"use client";

import { ActionForm, Checkbox, Field, FileUpload, Hidden, Select, TextArea } from "@/components/form";
import { FormSection } from "./ui";

export interface CourseFormValues {
  id?: string;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  category: string;
  subject: string;
  exam: string;
  language: string;
  audience: string;
  thumbnail_url: string;
  thumbnail_alt: string;
  price_paise: number;
  price_confirmed: boolean;
  syllabus_verified: boolean;
  validity_days: number | null;
  featured: boolean;
  sort_order: number;
  objectives: string;
  outcomes: string;
  syllabus: string;
  syllabus_note: string;
  features: string;
  lectures_info: string;
  materials_info: string;
  tests_info: string;
  live_info: string;
  certificate_enabled: boolean;
  meta_title: string;
  meta_description: string;
}

const empty: CourseFormValues = {
  title: "", slug: "", short_description: "", description: "", category: "Subject Course", subject: "", exam: "",
  language: "English", audience: "", thumbnail_url: "/images/fallback.webp", thumbnail_alt: "", price_paise: 0,
  price_confirmed: false, syllabus_verified: false, validity_days: null, featured: false, sort_order: 100,
  objectives: "", outcomes: "", syllabus: "", syllabus_note: "", features: "", lectures_info: "", materials_info: "",
  tests_info: "", live_info: "", certificate_enabled: false, meta_title: "", meta_description: "",
};

export function CourseForm({ course }: { course?: CourseFormValues }) {
  const c = course ?? empty;
  return (
    <ActionForm action="admin.course.save" className="space-y-5" submit={c.id ? "Save course" : "Create course"}>
      {c.id && <Hidden name="id" value={c.id} />}
      <FormSection title="Basics" description="Title, URL slug and catalogue placement.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" name="title" required defaultValue={c.title} />
          <Field label="Slug" name="slug" defaultValue={c.slug} hint="Leave blank to generate from the title." />
          <Field label="Category" name="category" defaultValue={c.category} />
          <Field label="Subject" name="subject" defaultValue={c.subject} />
          <Field label="Examination" name="exam" defaultValue={c.exam} />
          <Field label="Language" name="language" defaultValue={c.language} />
          <Field label="Sort order" name="sort_order" type="number" defaultValue={c.sort_order} />
          <Field label="Audience" name="audience" defaultValue={c.audience} />
        </div>
        <TextArea label="Short description" name="short_description" defaultValue={c.short_description} rows={2} />
        <TextArea label="Full description" name="description" defaultValue={c.description} rows={6} />
        <Checkbox label="Featured on the homepage" name="featured" defaultChecked={c.featured} />
        <Checkbox label="Issue a certificate on completion" name="certificate_enabled" defaultChecked={c.certificate_enabled} />
      </FormSection>

      <FormSection title="Price and access" description="Enrolment opens only after the course is published and both confirmation boxes are ticked.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (₹)" name="price_rupees" type="number" step="0.01" min={0} required defaultValue={(c.price_paise / 100).toString()} hint="Enter 0 for a free course." />
          <Field label="Validity (days)" name="validity_days" type="number" min={1} defaultValue={c.validity_days ?? ""} hint="Leave blank for lifetime access." />
        </div>
        <Checkbox label="Price confirmed" name="price_confirmed" defaultChecked={c.price_confirmed} hint="Required before students can enrol." />
        <Checkbox label="Syllabus verified" name="syllabus_verified" defaultChecked={c.syllabus_verified} hint="Required before students can enrol." />
      </FormSection>

      <FormSection title="Thumbnail">
        <FileUpload label="Course thumbnail" name="thumbnail_url" accept="image/jpeg,image/png,image/webp" defaultValue={c.thumbnail_url} isPublic asUrl hint="JPG, PNG or WebP. Stored as a public image URL." />
        <Field label="Thumbnail alt text" name="thumbnail_alt" defaultValue={c.thumbnail_alt} />
      </FormSection>

      <FormSection title="Syllabus and lists" description="Enter one item per line. In the syllabus, start a group with ## Heading.">
        <TextArea label="Objectives" name="objectives" defaultValue={c.objectives} rows={5} hint="One objective per line." />
        <TextArea label="Outcomes" name="outcomes" defaultValue={c.outcomes} rows={5} hint="One outcome per line." />
        <TextArea label="Syllabus" name="syllabus" defaultValue={c.syllabus} rows={10} hint="One topic per line. Use ## Group name for headings." />
        <TextArea label="Syllabus note" name="syllabus_note" defaultValue={c.syllabus_note} rows={2} />
        <TextArea label="Features" name="features" defaultValue={c.features} rows={4} hint="One feature per line." />
        <TextArea label="Lectures" name="lectures_info" defaultValue={c.lectures_info} rows={2} />
        <TextArea label="Study material" name="materials_info" defaultValue={c.materials_info} rows={2} />
        <TextArea label="Tests" name="tests_info" defaultValue={c.tests_info} rows={2} />
        <TextArea label="Live classes" name="live_info" defaultValue={c.live_info} rows={2} />
      </FormSection>

      <FormSection title="Search listing">
        <Field label="Meta title" name="meta_title" defaultValue={c.meta_title} />
        <TextArea label="Meta description" name="meta_description" defaultValue={c.meta_description} rows={2} />
      </FormSection>
    </ActionForm>
  );
}

export function FacultyAssign({ courseId, faculty, selected }: { courseId: string; faculty: { id: string; full_name: string; email: string }[]; selected: string[] }) {
  return (
    <ActionForm action="admin.course.faculty" submit="Save faculty" className="space-y-3">
      <Hidden name="id" value={courseId} />
      {faculty.length === 0 ? <p className="text-sm text-muted">No faculty accounts yet. Create them under Staff.</p> : faculty.map((f) => (
        <label key={f.id} className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" className="check" name="faculty_ids[]" value={f.id} defaultChecked={selected.includes(f.id)} />
          <span>{f.full_name} <span className="text-muted">({f.email})</span></span>
        </label>
      ))}
    </ActionForm>
  );
}

export function MergeCourse({ sourceId, courses }: { sourceId: string; courses: { id: string; title: string }[] }) {
  return (
    <ActionForm action="admin.course.merge" submit="Merge into selected course" submitClass="btn btn-danger" confirm="Merge this course into the selected course? Enrolments, orders and content move to the surviving course. This cannot be undone.">
      <Hidden name="source_id" value={sourceId} />
      <Select label="Surviving course" name="target_id" required placeholder="Choose a course" options={courses.filter((c) => c.id !== sourceId).map((c) => ({ value: c.id, label: c.title }))} />
    </ActionForm>
  );
}
