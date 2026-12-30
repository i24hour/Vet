"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { callAction, toast } from "@/components/form";

export interface PublicQuestion {
  id: string; prompt: string; options: string[]; subject: string; marks: number; negative: number;
}

function clock(seconds: number) {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function ExamPlayer({
  attemptId, title, questions, initial, remainingSeconds,
}: {
  attemptId: string; title: string; questions: PublicQuestion[]; initial: Record<string, number>; remainingSeconds: number;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>(() => ({ ...initial }));
  const [review, setReview] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState(remainingSeconds);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const q = questions[index];

  const payload = useCallback(() => {
    const out: Record<string, number | null> = {};
    for (const item of questions) out[item.id] = answersRef.current[item.id] ?? null;
    return out;
  }, [questions]);

  const save = useCallback(async (submit: boolean) => {
    const r = await callAction<{ submitted: boolean }>(submit ? "test.submit" : "test.save", { attemptId, answers: payload() });
    if (r.submitted) {
      submitted.current = true;
      router.refresh();
      return true;
    }
    return false;
  }, [attemptId, payload, router]);

  useEffect(() => {
    // Measure against a fixed deadline so throttled background tabs stay accurate.
    const deadline = Date.now() + remainingSeconds * 1000;
    const t = setInterval(() => setLeft(Math.ceil((deadline - Date.now()) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (left > 0 || submitted.current) return;
    submitted.current = true;
    setBusy(true);
    save(true).catch((err) => {
      submitted.current = false;
      toast((err as Error).message, "error");
    }).finally(() => setBusy(false));
  }, [left, save]);

  useEffect(() => {
    const t = setTimeout(() => { save(false).catch(() => undefined); }, 900);
    return () => clearTimeout(t);
  }, [answers, save]);

  useEffect(() => {
    const t = setInterval(() => { save(false).catch(() => undefined); }, 20000);
    return () => clearInterval(t);
  }, [save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== "radio")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") e.preventDefault();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(questions.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (e.key >= "1" && e.key <= "9" && q) {
        const n = Number(e.key) - 1;
        if (n < q.options.length) setAnswers((a) => ({ ...a, [q.id]: n }));
      }
      if ((e.key === "m" || e.key === "M") && q) setReview((r) => ({ ...r, [q.id]: !r[q.id] }));
      if ((e.key === "c" || e.key === "C") && q) setAnswers((a) => ({ ...a, [q.id]: null }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, questions.length]);

  const counts = useMemo(() => {
    let answered = 0, marked = 0;
    for (const item of questions) {
      if (answers[item.id] != null) answered++;
      if (review[item.id]) marked++;
    }
    return { answered, marked, unanswered: questions.length - answered };
  }, [answers, questions, review]);

  async function submit() {
    if (!window.confirm("Submit this test now? You cannot change answers after submission.")) return;
    setBusy(true);
    try {
      await save(true);
    } catch (err) {
      toast((err as Error).message, "error");
      setBusy(false);
    }
  }

  if (!q) return <p className="p-6">This paper has no questions.</p>;

  return (
    <div className="min-h-dvh bg-mist">
      <header className="sticky top-0 z-20 border-b border-line bg-navy text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs tracking-[0.16em] text-gold uppercase">Examination</p>
            <h1 className="font-serif text-lg text-white">{title}</h1>
          </div>
          <div className={`rounded-md px-3 py-1.5 font-mono text-lg ${left <= 60 ? "bg-red-700" : "bg-white/10"}`} role="timer" aria-label="Time remaining">
            {clock(left)}
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto grid max-w-7xl items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_280px]">
        <section className="card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <p>Question {index + 1} of {questions.length}</p>
            <p>{q.subject} · {q.marks} mark{q.marks === 1 ? "" : "s"}{q.negative ? ` · −${q.negative} if incorrect` : ""}</p>
          </div>
          <h2 className="mt-4 text-xl font-semibold leading-snug">{q.prompt}</h2>
          <fieldset className="mt-6 space-y-3">
            <legend className="sr-only">Answer options</legend>
            {q.options.map((opt, i) => {
              const selected = answers[q.id] === i;
              return (
                <label key={i} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 ${selected ? "border-teal bg-teal-soft" : "border-line bg-white hover:border-teal/40"}`}>
                  <input type="radio" className="mt-1 accent-teal" name={q.id} checked={selected} onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
                  <span><span className="mr-2 font-semibold text-navy">{String.fromCharCode(65 + i)}.</span>{opt}</span>
                </label>
              );
            })}
          </fieldset>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="btn btn-quiet" onClick={() => setReview((r) => ({ ...r, [q.id]: !r[q.id] }))}>
              {review[q.id] ? "Unmark review" : "Mark for review"}
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setAnswers((a) => ({ ...a, [q.id]: null }))}>Clear response</button>
            <div className="ml-auto flex gap-2">
              <button type="button" className="btn btn-outline" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Previous</button>
              <button type="button" className="btn btn-primary" disabled={index === questions.length - 1} onClick={() => setIndex((i) => i + 1)}>Next</button>
            </div>
          </div>
          <p className="mt-4 hidden text-xs text-muted sm:block">Keyboard: 1–4 select an option, arrows move, M marks for review, C clears.</p>
        </section>

        <aside className="space-y-4">
          <div className="card p-4">
            <p className="text-sm font-medium text-navy">Question palette</p>
            <p className="mt-1 text-xs text-muted">{counts.answered} answered · {counts.marked} marked · {counts.unanswered} unanswered</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {questions.map((item, i) => {
                const answered = answers[item.id] != null;
                const marked = review[item.id];
                const tone = marked ? "bg-gold text-navy" : answered ? "bg-teal text-white" : "border border-line bg-mist text-slate";
                return (
                  <button key={item.id} type="button" onClick={() => setIndex(i)} className={`grid size-10 place-items-center rounded-md text-sm font-semibold ${tone} ${i === index ? "ring-2 ring-navy ring-offset-2" : ""}`}>
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={submit}>Submit test</button>
        </aside>
      </main>
    </div>
  );
}
