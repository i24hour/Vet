"use client";
import { useState, type ReactNode } from "react";
import { ActionForm, Field, Hidden, Modal, Select, TextArea } from "../form";

export interface EnquiryDefaults { name?: string; email?: string; mobile?: string; college?: string; qualification?: string }
type Props = { courses: { id: string; title: string }[]; courseId?: string; defaults?: EnquiryDefaults; contact?: boolean };

export function EnquiryForm({ courses, courseId, defaults = {}, contact }: Props) {
  const [started] = useState(() => Date.now());
  return (
    <ActionForm action="enquiry.submit" data={{ started, ...(contact ? {} : { kind: "course" }) }} submit={contact ? "Send Message" : "Submit Enquiry"} submitClass="btn btn-primary w-full sm:w-auto" done>
      <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student name" name="name" required autoComplete="name" defaultValue={defaults.name} />
        <Field label="Mobile number" name="mobile" type="tel" required autoComplete="tel" inputMode="tel" placeholder="10-digit mobile number" defaultValue={defaults.mobile} />
        <Field label="Email address" name="email" type="email" required autoComplete="email" defaultValue={defaults.email} wrap="sm:col-span-2" />
        {contact && (
          <Select label="How can we help?" name="kind" defaultValue="admission" wrap="sm:col-span-2" options={[
            { value: "admission", label: "Admission" }, { value: "course", label: "Course information" }, { value: "technical", label: "Technical support" },
            { value: "payment", label: "Payment or refund" }, { value: "contact", label: "General enquiry" },
          ]} />
        )}
        <Field label="College or university" name="college" defaultValue={defaults.college} />
        <Field label="Current year or qualification" name="qualification" placeholder="e.g. BVSc 3rd year" defaultValue={defaults.qualification} />
        {courseId ? (
          <>
            <Hidden name="course_id" value={courseId} />
            <Field label="Course interested in" name="course_display" value={courses.find((c) => c.id === courseId)?.title ?? ""} readOnly disabled wrap="sm:col-span-2" />
          </>
        ) : (
          <Select label="Course interested in" name="course_id" required={!contact} placeholder={contact ? "General / not sure yet" : "Select a course"} defaultValue="" wrap="sm:col-span-2"
            options={courses.map((c) => ({ value: c.id, label: c.title }))} />
        )}
        <TextArea label="Message or question" name="message" required rows={4} wrap="sm:col-span-2" />
        <Select label="Preferred contact method" name="contact_method" defaultValue="phone" wrap="sm:col-span-2"
          options={[{ value: "phone", label: "Phone call" }, { value: "whatsapp", label: "WhatsApp" }, { value: "email", label: "Email" }]} />
      </div>
      <p className="text-xs text-muted">We use these details only to respond to your enquiry. See our <a href="/privacy" className="link">Privacy Policy</a>.</p>
    </ActionForm>
  );
}

export function EnquiryButton({ children = "Send Enquiry", className = "btn btn-outline", ...props }: Props & { children?: ReactNode; className?: string }) {
  return <Modal trigger={children} title="Send an Enquiry" className={className}><EnquiryForm {...props} /></Modal>;
}
