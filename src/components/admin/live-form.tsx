"use client";

import { ActionForm, Checkbox, Field, Hidden, Select, TextArea } from "@/components/form";

export function LiveForm({
  courses, item,
}: {
  courses: { id: string; title: string }[];
  item?: { id: string; course_id: string; title: string; description: string; starts_at: string; duration_minutes: number; meeting_url: string };
}) {
  return (
    <ActionForm action="admin.live.save" submit={item ? "Save class" : "Schedule class"} className="space-y-4">
      {item && <Hidden name="id" value={item.id} />}
      <Select label="Course" name="course_id" required defaultValue={item?.course_id} placeholder="Choose a course" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
      <Field label="Title" name="title" required defaultValue={item?.title} />
      <TextArea label="Description" name="description" defaultValue={item?.description} rows={3} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts at" name="starts_at" type="datetime-local" required defaultValue={item?.starts_at} hint="Indian Standard Time." />
        <Field label="Duration (minutes)" name="duration_minutes" type="number" min={15} defaultValue={item?.duration_minutes ?? 60} />
      </div>
      <Field label="Meeting link" name="meeting_url" defaultValue={item?.meeting_url} placeholder="https://" hint="Must start with https://. Students join from the dashboard; the link is never emailed." />
      {!item && <Checkbox label="Notify enrolled students" name="notify" defaultChecked hint="Sends an email and in-app notice without the meeting URL." />}
    </ActionForm>
  );
}
