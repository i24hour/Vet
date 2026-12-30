"use client";

import { useState } from "react";
import { ActionForm, Checkbox, Field, FileUpload, Hidden, Select, TextArea } from "@/components/form";
import { FormSection } from "./ui";

export function LessonForm({
  chapterId, lesson,
}: {
  chapterId: string;
  lesson?: {
    id: string; title: string; summary: string; body: string; practice: string; duration_minutes: number;
    is_preview: boolean; published: boolean; video_provider: string; video_ref: string; video_low_ref: string;
  };
}) {
  const [provider, setProvider] = useState(lesson?.video_provider ?? "none");
  return (
    <ActionForm action="admin.lesson.save" className="space-y-5" submit={lesson ? "Save lesson" : "Create lesson"}>
      <Hidden name="chapter_id" value={chapterId} />
      {lesson && <Hidden name="id" value={lesson.id} />}
      <FormSection title="Lesson">
        <Field label="Title" name="title" required defaultValue={lesson?.title} />
        <TextArea label="Summary" name="summary" defaultValue={lesson?.summary} rows={2} />
        <TextArea label="Body (Markdown)" name="body" defaultValue={lesson?.body} rows={12} hint="Supports headings, lists, bold, italic and links." />
        <TextArea label="Practice questions" name="practice" defaultValue={lesson?.practice} rows={6} hint="Markdown shown after the lesson." />
        <Field label="Duration (minutes)" name="duration_minutes" type="number" min={0} defaultValue={lesson?.duration_minutes ?? 0} />
        <Checkbox label="Free preview" name="is_preview" defaultChecked={lesson?.is_preview} />
        <Checkbox label="Published" name="published" defaultChecked={lesson?.published ?? true} />
      </FormSection>
      <FormSection title="Video" description="Use a Bunny Stream video id, or upload MP4/WebM. An optional lower-quality file can be offered on slow connections.">
        <label className="block">
          <span className="label">Video source</span>
          <select className="input" name="video_provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="none">No video</option>
            <option value="bunny">Bunny Stream</option>
            <option value="file">Uploaded file</option>
          </select>
        </label>
        {provider === "bunny" && <Field label="Bunny video id" name="video_ref" defaultValue={lesson?.video_provider === "bunny" ? lesson.video_ref : ""} required />}
        {provider === "file" && (
          <>
            <FileUpload label="Video file (MP4 or WebM)" name="video_ref" accept="video/mp4,video/webm" defaultValue={lesson?.video_provider === "file" ? lesson.video_ref : ""} />
            <FileUpload label="Low-quality video (optional)" name="video_low_ref" accept="video/mp4,video/webm" defaultValue={lesson?.video_low_ref} />
          </>
        )}
        {provider === "none" && <Hidden name="video_ref" value="" />}
      </FormSection>
    </ActionForm>
  );
}

export function ResourceForm({ courseId, lessonId }: { courseId: string; lessonId?: string }) {
  const [kind, setKind] = useState("pdf");
  return (
    <ActionForm action="admin.resource.save" submit="Add resource" reset className="space-y-4">
      <Hidden name="course_id" value={courseId} />
      {lessonId && <Hidden name="lesson_id" value={lessonId} />}
      <Field label="Title" name="title" required />
      <label className="block">
        <span className="label">Kind</span>
        <select className="input" name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="pdf">PDF</option>
          <option value="presentation">Presentation</option>
          <option value="image">Image</option>
          <option value="reading">Reading link</option>
        </select>
      </label>
      {kind === "reading"
        ? <Field label="Reading URL" name="url" placeholder="https://" required hint="Must start with https://." />
        : <FileUpload label="File" name="file_id" accept={kind === "image" ? "image/jpeg,image/png,image/webp" : kind === "presentation" ? ".ppt,.pptx" : "application/pdf"} />}
      <Checkbox label="Allow download" name="downloadable" defaultChecked />
    </ActionForm>
  );
}
