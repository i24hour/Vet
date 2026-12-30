"use client";

import { useState } from "react";
import { ActionForm, Checkbox, Field, Hidden, Select, TextArea } from "@/components/form";

export function MarkingPresets() {
  const apply = (correct: string, negative: string) => {
    const form = document.getElementById("test-form")?.closest("form");
    const a = form?.elements.namedItem("marks_correct") as HTMLInputElement | null;
    const b = form?.elements.namedItem("negative_marks") as HTMLInputElement | null;
    if (a) a.value = correct;
    if (b) b.value = negative;
  };
  return (
    <div className="flex flex-wrap gap-2">
      {([["+4 / −1", "4", "1"], ["+1 / −0.25", "1", "0.25"], ["+2 / −0.5", "2", "0.5"], ["+1 / 0", "1", "0"]] as const).map(([label, c, n]) => (
        <button key={label} type="button" className="btn btn-quiet btn-sm" onClick={() => apply(c, n)}>{label}</button>
      ))}
    </div>
  );
}

export function QuestionForm({ testId, question }: {
  testId: string;
  question?: { id: string; prompt: string; options: string[]; correct_index: number; explanation: string; subject: string; marks: number | null; negative_marks: number | null; lock_options: boolean };
}) {
  const [options, setOptions] = useState(question?.options?.length ? question.options : ["", "", "", ""]);
  return (
    <ActionForm action="admin.question.save" data={{ options }} submit={question ? "Save question" : "Add question"} reset={!question} className="space-y-4" onSuccess={() => { if (!question) setOptions(["", "", "", ""]); }}>
      <Hidden name="test_id" value={testId} />
      {question && <Hidden name="id" value={question.id} />}
      <TextArea label="Question" name="prompt" required defaultValue={question?.prompt} rows={3} />
      <div className="space-y-3">
        {options.map((opt, i) => (
          <label key={i} className="block">
            <span className="label">Option {String.fromCharCode(65 + i)}</span>
            <input className="input" value={opt} onChange={(e) => setOptions((s) => s.map((v, j) => (j === i ? e.target.value : v)))} required />
          </label>
        ))}
        <div className="flex flex-wrap gap-2">
          {options.length < 8 && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOptions((s) => [...s, ""])}>Add option</button>}
          {options.length > 4 && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOptions((s) => s.slice(0, -1))}>Remove last option</button>}
        </div>
      </div>
      <Select label="Correct answer" name="correct_index" defaultValue={String(question?.correct_index ?? 0)} options={options.map((_, i) => ({ value: String(i), label: `Option ${String.fromCharCode(65 + i)}` }))} />
      <TextArea label="Explanation" name="explanation" defaultValue={question?.explanation} rows={3} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Subject" name="subject" defaultValue={question?.subject} />
        <Field label="Marks override" name="marks" type="number" step="0.25" defaultValue={question?.marks ?? ""} hint="Leave blank to use the test default." />
        <Field label="Negative marks override" name="negative_marks" type="number" step="0.25" defaultValue={question?.negative_marks ?? ""} />
      </div>
      <Checkbox label="Lock option order" name="lock_options" defaultChecked={question?.lock_options} hint="Keep this question's options in the stored order even when the test shuffles options." />
    </ActionForm>
  );
}

export function ImportQuestions({ testId }: { testId: string }) {
  return (
    <ActionForm action="admin.question.import" submit="Import questions" className="space-y-4">
      <Hidden name="test_id" value={testId} />
      <TextArea
        label="Paste questions"
        name="raw"
        required
        rows={12}
        hint="CSV with a header row (prompt, option_a, option_b, option_c, option_d, correct, explanation, subject, marks, negative_marks, lock_options) or blocks of text: Q: … then A) B) C) D), Answer: B, Explanation:, Subject:. Separate text questions with a blank line. Correct may be A–H or 1-based."
      />
    </ActionForm>
  );
}
