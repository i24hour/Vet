import { AppError } from "@/lib/errors";

export interface ParsedQuestion {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
  subject: string;
  marks: number | null;
  negative_marks: number | null;
  lock_options: boolean;
}

function letterIndex(raw: string, n: number): number {
  const v = raw.trim();
  if (/^\d+$/.test(v)) {
    const i = Number(v);
    if (i >= 1 && i <= n) return i - 1;
    if (i >= 0 && i < n) return i;
  }
  const letter = v.toUpperCase();
  if (/^[A-Z]$/.test(letter)) {
    const i = letter.charCodeAt(0) - 65;
    if (i >= 0 && i < n) return i;
  }
  throw new AppError(`Could not read the correct answer "${raw}". Use A, B, C… or a 1-based number.`);
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function numOrNull(v: string | undefined): number | null {
  if (v == null || v.trim() === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new AppError(`"${v}" is not a number.`);
  return n;
}

function truthy(v: string | undefined) {
  return /^(1|true|yes|y|on)$/i.test((v ?? "").trim());
}

function finish(q: ParsedQuestion, line: number): ParsedQuestion {
  if (!q.prompt) throw new AppError(`Question ${line} is missing a prompt.`);
  const options = q.options.map((o) => o.trim()).filter(Boolean);
  if (options.length < 4) throw new AppError(`Question ${line} needs at least 4 options.`);
  if (q.correct_index < 0 || q.correct_index >= options.length) throw new AppError(`Question ${line} has an invalid correct answer.`);
  return { ...q, options };
}

function parseCsv(text: string): ParsedQuestion[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const looksHeader = header.includes("prompt") || header.includes("question") || header.includes("option_a") || header.includes("a");
  const rows = looksHeader ? lines.slice(1) : lines;
  const idx = (names: string[], fallback: number) => {
    const i = names.map((n) => header.indexOf(n)).find((n) => n >= 0);
    return looksHeader ? (i ?? -1) : fallback;
  };
  const iPrompt = idx(["prompt", "question"], 0);
  const optionIdx = looksHeader
    ? header.map((h, i) => (/^option_?[a-z0-9]+$/.test(h) || /^[a-h]$/.test(h) ? i : -1)).filter((i) => i >= 0)
    : [1, 2, 3, 4, 5, 6, 7, 8];
  const iCorrect = idx(["correct", "answer", "correct_index"], looksHeader ? -1 : 5);
  const iExpl = idx(["explanation", "explain"], looksHeader ? -1 : 6);
  const iSub = idx(["subject"], looksHeader ? -1 : 7);
  const iMarks = idx(["marks"], looksHeader ? -1 : 8);
  const iNeg = idx(["negative_marks", "negative"], looksHeader ? -1 : 9);
  const iLock = idx(["lock_options", "lock"], looksHeader ? -1 : 10);

  return rows.map((line, n) => {
    const cols = splitCsvLine(line);
    const options = (optionIdx.length ? optionIdx : [1, 2, 3, 4]).map((i) => cols[i] ?? "").filter((v, i, a) => v || i < 4 || a.slice(i).some(Boolean));
    const filled = options.filter(Boolean);
    const correctRaw = iCorrect >= 0 ? cols[iCorrect] ?? "" : "";
    return finish({
      prompt: cols[iPrompt] ?? "",
      options: filled.length >= 4 ? filled : options,
      correct_index: letterIndex(correctRaw || "A", Math.max(filled.length, 4)),
      explanation: iExpl >= 0 ? cols[iExpl] ?? "" : "",
      subject: iSub >= 0 ? cols[iSub] ?? "" : "",
      marks: iMarks >= 0 ? numOrNull(cols[iMarks]) : null,
      negative_marks: iNeg >= 0 ? numOrNull(cols[iNeg]) : null,
      lock_options: iLock >= 0 ? truthy(cols[iLock]) : false,
    }, n + 1);
  });
}

function parseText(text: string): ParsedQuestion[] {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((block, n) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    let prompt = "";
    const options: string[] = [];
    let correct = "";
    let explanation = "";
    let subject = "";
    let marks: number | null = null;
    let negative: number | null = null;
    let lock = false;
    for (const line of lines) {
      const q = /^(?:Q(?:uestion)?\s*[:.)-]\s*|\d+[.)]\s*)(.+)$/i.exec(line);
      const opt = /^([A-H])[).:-]\s*(.+)$/i.exec(line);
      const ans = /^(?:Answer|Correct|Ans)\s*[:.)-]\s*(.+)$/i.exec(line);
      const exp = /^(?:Explanation|Explain)\s*[:.)-]\s*(.+)$/i.exec(line);
      const sub = /^Subject\s*[:.)-]\s*(.+)$/i.exec(line);
      const mk = /^Marks\s*[:.)-]\s*(.+)$/i.exec(line);
      const ng = /^(?:Negative(?:_marks)?|Neg)\s*[:.)-]\s*(.+)$/i.exec(line);
      const lk = /^Lock(?:_options)?\s*[:.)-]\s*(.+)$/i.exec(line);
      if (q) prompt = q[1];
      else if (opt) options.push(opt[2]);
      else if (ans) correct = ans[1];
      else if (exp) explanation = exp[1];
      else if (sub) subject = sub[1];
      else if (mk) marks = numOrNull(mk[1]);
      else if (ng) negative = numOrNull(ng[1]);
      else if (lk) lock = truthy(lk[1]);
      else if (!prompt) prompt = line;
      else prompt += ` ${line}`;
    }
    return finish({
      prompt, options, correct_index: letterIndex(correct || "A", Math.max(options.length, 4)),
      explanation, subject, marks, negative_marks: negative, lock_options: lock,
    }, n + 1);
  });
}

export function parseQuestionImport(raw: string): ParsedQuestion[] {
  const text = raw.trim();
  if (!text) throw new AppError("Paste questions to import.");
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const csvLike = first.includes(",") && !/^Q(?:uestion)?\s*[:.)-]/i.test(first);
  const parsed = csvLike ? parseCsv(text) : parseText(text);
  if (!parsed.length) throw new AppError("No questions were found in the pasted text.");
  if (parsed.length > 200) throw new AppError("Import at most 200 questions at a time.");
  return parsed;
}
