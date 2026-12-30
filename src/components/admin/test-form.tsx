"use client";

import { useState } from "react";
import { ActionForm, Checkbox, Field, Hidden, Select, TextArea } from "@/components/form";
import { MarkingPresets } from "./question-form";
import { FormSection } from "./ui";

export function TestForm({
  courses, lessons, test, allowAcademyWide,
}: {
  courses: { id: string; title: string }[];
  lessons: { id: string; title: string; course_id: string }[];
  allowAcademyWide: boolean;
  test?: {
    id: string; course_id: string | null; lesson_id: string | null; title: string; description: string; kind: string; subject: string;
    duration_minutes: number; marks_correct: number; negative_marks: number; shuffle_questions: boolean; shuffle_options: boolean;
    max_attempts: number; review_mode: string; available_from: string; available_until: string;
  };
}) {
  const [courseId, setCourseId] = useState(test?.course_id ?? "");
  const courseLessons = lessons.filter((l) => l.course_id === courseId);
  return (
    <ActionForm action="admin.test.save" className="space-y-5" submit={test ? "Save test" : "Create test"}>
      <div id="test-form">
        {test && <Hidden name="id" value={test.id} />}
        <FormSection title="Test details">
          <Field label="Title" name="title" required defaultValue={test?.title} />
          <TextArea label="Description" name="description" defaultValue={test?.description} rows={3} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Course" name="course_id" value={courseId} onChange={(e) => setCourseId(e.target.value)} placeholder={allowAcademyWide ? "Academy-wide (no course)" : "Choose a course"} options={courses.map((c) => ({ value: c.id, label: c.title }))} required={!allowAcademyWide} />
            <Select key={courseId} label="Linked lesson" name="lesson_id" defaultValue={courseId === test?.course_id ? test?.lesson_id ?? "" : ""} placeholder={courseId ? "None" : "Choose a course first"} options={courseLessons.map((l) => ({ value: l.id, label: l.title }))} />
            <Select label="Kind" name="kind" defaultValue={test?.kind ?? "topic"} options={[
              { value: "topic", label: "Topic-wise" }, { value: "subject", label: "Subject-wise" }, { value: "mock", label: "Full-length Mock" },
              { value: "previous_year", label: "Previous-year Practice" }, { value: "quiz", label: "Lesson Quiz" },
            ]} />
            <Field label="Subject" name="subject" defaultValue={test?.subject} />
            <Field label="Duration (minutes)" name="duration_minutes" type="number" min={1} required defaultValue={test?.duration_minutes ?? 30} />
            <Field label="Max attempts" name="max_attempts" type="number" min={0} defaultValue={test?.max_attempts ?? 0} hint="0 means unlimited." />
          </div>
        </FormSection>
        <div className="mt-5">
          <FormSection title="Marking" description="Choose a preset or enter custom marks.">
            <MarkingPresets />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Marks for a correct answer" name="marks_correct" type="number" step="0.25" required defaultValue={test?.marks_correct ?? 1} />
              <Field label="Negative marks" name="negative_marks" type="number" step="0.25" required defaultValue={test?.negative_marks ?? 0} />
            </div>
            <Checkbox label="Shuffle questions" name="shuffle_questions" defaultChecked={test?.shuffle_questions} />
            <Checkbox label="Shuffle options" name="shuffle_options" defaultChecked={test?.shuffle_options} />
            <Select label="Review mode" name="review_mode" defaultValue={test?.review_mode ?? "immediate"} options={[
              { value: "immediate", label: "Immediately after submit" }, { value: "after_close", label: "After the test closes" }, { value: "never", label: "Never" },
            ]} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Available from" name="available_from" type="datetime-local" defaultValue={test?.available_from} hint="Indian Standard Time." />
              <Field label="Available until" name="available_until" type="datetime-local" defaultValue={test?.available_until} />
            </div>
          </FormSection>
        </div>
      </div>
    </ActionForm>
  );
}
