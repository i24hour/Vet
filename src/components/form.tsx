"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, X, CheckCircle2 } from "lucide-react";

export class ActionError extends Error {
  constructor(message: string, public fields: Record<string, string> = {}, public status = 0) { super(message); }
}

export async function callAction<T = any>(name: string, data: object = {}, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1/actions/${name}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data), ...init });
  } catch {
    throw new ActionError("Network error. Check your connection and try again.");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ActionError(json.error || "Something went wrong. Please try again.", json.fields, res.status);
  return json as T;
}

export function toast(message: string, tone: "ok" | "error" = "ok") {
  window.dispatchEvent(new CustomEvent("toast", { detail: { message, tone } }));
}

const FormCtx = createContext<{ fields: Record<string, string>; busy: boolean; close?: () => void }>({ fields: {}, busy: false });
const ModalCtx = createContext<(() => void) | undefined>(undefined);

function collect(form: HTMLFormElement) {
  const data: Record<string, unknown> = {};
  const fd = new FormData(form);
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string") continue;
    if (k.endsWith("[]")) ((data[k.slice(0, -2)] ??= []) as string[]).push(v);
    else data[k] = v;
  }
  form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name]').forEach((c) => {
    if (!c.name.endsWith("[]")) data[c.name] = c.checked;
  });
  return data;
}

interface FormProps {
  action: string;
  data?: Record<string, unknown>;
  children: ReactNode;
  className?: string;
  submit?: string;
  submitClass?: string;
  reset?: boolean;
  /** Replace the form with the success message. */
  done?: boolean;
  confirm?: string;
  onSuccess?: (r: any) => void;
  footer?: ReactNode;
  /** Report how long the form was open, measured on the client so clock skew cannot matter. */
  timed?: boolean;
}

export function ActionForm({ action, data, children, className = "space-y-5", submit = "Save", submitClass = "btn btn-primary", reset, done, confirm, onSuccess, footer, timed }: FormProps) {
  const opened = useRef(0);
  useEffect(() => { opened.current = Date.now(); }, []);
  const router = useRouter();
  const close = useContext(ModalCtx);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [ok, setOk] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (busy || (confirm && !window.confirm(confirm))) return;
    const form = e.currentTarget;
    setBusy(true); setError(""); setFields({}); setOk("");
    try {
      const r = await callAction(action, { ...collect(form), ...data, ...(timed ? { elapsed: Date.now() - opened.current } : {}) });
      if (r.redirect) {
        if (action.startsWith("auth.")) window.location.assign(r.redirect);
        else { if (r.message) toast(r.message); setBusy(false); close?.(); router.push(r.redirect); router.refresh(); }
        return;
      }
      if (reset) form.reset();
      onSuccess?.(r);
      if (close && !done) { if (r.message) toast(r.message); close(); }
      else if (r.message) setOk(r.message);
      router.refresh();
    } catch (err) {
      const e2 = err as ActionError;
      setError(e2.message); setFields(e2.fields ?? {});
    }
    setBusy(false);
  }

  if (done && ok) {
    return (
      <div role="status" className="flex flex-col items-center py-8 text-center">
        <CheckCircle2 className="size-12 text-teal" strokeWidth={1.5} />
        <p className="mt-4 max-w-sm text-base font-medium text-navy">{ok}</p>
        {close && <button type="button" className="btn btn-outline mt-6" onClick={close}>Close</button>}
      </div>
    );
  }
  return (
    <FormCtx.Provider value={{ fields, busy }}>
      <form onSubmit={onSubmit} className={className} noValidate>
        {children}
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {ok && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{ok}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className={submitClass}>{busy && <Loader2 className="size-4 animate-spin" />}{submit}</button>
          {footer}
        </div>
      </form>
    </FormCtx.Provider>
  );
}

export function ActionButton({ action, data, children, className = "btn btn-quiet btn-sm", confirm, title }: { action: string; data?: object; children: ReactNode; className?: string; confirm?: string; title?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" title={title} aria-label={title} disabled={busy} className={className} onClick={async () => {
      if (confirm && !window.confirm(confirm)) return;
      setBusy(true);
      try {
        const r = await callAction(action, data);
        if (r.redirect) {
          if (action.startsWith("auth.")) return window.location.assign(r.redirect);
          router.push(r.redirect);
        }
        if (r.message) toast(r.message);
        router.refresh();
      } catch (err) {
        toast((err as Error).message, "error");
      }
      setBusy(false);
    }}>
      {busy && <Loader2 className="size-3.5 animate-spin" />}{children}
    </button>
  );
}

type Meta = { label: string; name: string; hint?: string; required?: boolean; wrap?: string };

function Wrap({ id, label, name, hint, required, wrap, children }: Meta & { id: string; children: ReactNode }) {
  const err = useContext(FormCtx).fields[name];
  return (
    <div className={wrap}>
      <label htmlFor={id} className="label">{label}{required && <span className="text-red-600" aria-hidden> *</span>}</label>
      {children}
      {err ? <p id={`${id}-e`} className="mt-1.5 text-xs text-red-700">{err}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
function useField(name: string) {
  const id = useId();
  const err = useContext(FormCtx).fields[name];
  return { id, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-e` : undefined };
}

export function Field({ label, name, hint, required, wrap, ...rest }: Meta & InputHTMLAttributes<HTMLInputElement>) {
  const f = useField(name);
  return <Wrap id={f.id} {...{ label, name, hint, required, wrap }}><input className="input" name={name} required={required} {...f} {...rest} /></Wrap>;
}
export function TextArea({ label, name, hint, required, wrap, rows = 4, ...rest }: Meta & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const f = useField(name);
  return <Wrap id={f.id} {...{ label, name, hint, required, wrap }}><textarea className="input" name={name} rows={rows} required={required} {...f} {...rest} /></Wrap>;
}
export type Option = string | { value: string; label: string };
export function Select({ label, name, hint, required, wrap, options, placeholder, ...rest }: Meta & SelectHTMLAttributes<HTMLSelectElement> & { options: Option[]; placeholder?: string }) {
  const f = useField(name);
  return (
    <Wrap id={f.id} {...{ label, name, hint, required, wrap }}>
      <select className="input" name={name} required={required} {...f} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => { const v = typeof o === "string" ? { value: o, label: o } : o; return <option key={v.value} value={v.value}>{v.label}</option>; })}
      </select>
    </Wrap>
  );
}
export function Checkbox({ label, name, hint, ...rest }: { label: ReactNode; name: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const err = useContext(FormCtx).fields[name];
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate">
        <input type="checkbox" className="check" name={name} {...rest} />
        <span>{label}{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
      </label>
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
    </div>
  );
}
export const Hidden = ({ name, value }: { name: string; value: string }) => <input type="hidden" name={name} value={value} />;

export function Modal({ trigger, title, children, className = "btn btn-primary", wide, defaultOpen }: { trigger: ReactNode; title: string; children: ReactNode; className?: string; wide?: boolean; defaultOpen?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(!!defaultOpen);
  const close = () => { ref.current?.close(); setOpen(false); };
  return (
    <>
      <button type="button" className={className} onClick={() => { setOpen(true); ref.current?.showModal(); }}>{trigger}</button>
      <dialog ref={(el) => { ref.current = el; if (el && open && !el.open) el.showModal(); }} onClose={() => setOpen(false)} aria-label={title}
        onClick={(e) => { if (e.target === ref.current) close(); }}
        className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-xl bg-white p-0 text-left text-slate shadow-2xl ${wide ? "max-w-3xl" : "max-w-xl"}`}>
        {open && (
          <ModalCtx.Provider value={close}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-6 py-4">
              <h2 className="text-xl font-semibold !text-navy">{title}</h2>
              <button type="button" onClick={close} aria-label="Close" className="rounded-md p-1.5 text-muted hover:bg-mist"><X className="size-5" /></button>
            </div>
            <div className="p-6">{children}</div>
          </ModalCtx.Provider>
        )}
      </dialog>
    </>
  );
}

const EXT: Record<string, string> = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", ppt: "application/vnd.ms-powerpoint",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function put(url: string, body: Blob, headers: Record<string, string>, onProgress: (f: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    Object.entries(headers).forEach(([k, v]) => x.setRequestHeader(k, v));
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => {
      if (x.status < 300) return resolve();
      let msg = "Upload failed.";
      try { msg = JSON.parse(x.responseText).error || msg; } catch {}
      reject(new Error(msg));
    };
    x.onerror = () => reject(new Error("Upload failed. Check your connection."));
    x.send(body);
  });
}

async function post(url: string, data: object) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed.");
  return json;
}

export async function uploadFile(file: File, visibility: "public" | "private", onProgress: (f: number) => void) {
  const mime = EXT[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? file.type;
  const start = await post("/api/uploads", { name: file.name, mime, size: file.size, visibility });
  if (start.storage === "s3") await put(start.uploadUrl, file, { "content-type": mime }, onProgress);
  else {
    for (let i = 0, off = 0; off < file.size; i++, off += start.chunkSize) {
      const part = file.slice(off, off + start.chunkSize);
      await put(`/api/uploads/${start.id}?idx=${i}`, part, { "content-type": "application/octet-stream" }, (f) => onProgress((off + f * part.size) / file.size));
    }
  }
  return (await post(`/api/uploads/${start.id}`, {})) as { id: string; name: string; url: string; mime: string };
}

/** Uploads a file and stores its id (or public URL when `asUrl`) in a hidden input. */
export function FileUpload({ label, name, accept, defaultValue = "", isPublic, asUrl, hint }: { label: string; name: string; accept: string; defaultValue?: string | null; isPublic?: boolean; asUrl?: boolean; hint?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [fileName, setFileName] = useState(defaultValue ? "Current file" : "");
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState("");
  const f = useField(name);
  return (
    <Wrap id={f.id} label={label} name={name} hint={hint}>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-[#cfd6e0] bg-mist p-3">
        {asUrl && value && <img src={value} alt="Selected preview" className="h-14 w-20 rounded object-cover" />}
        <label className="btn btn-quiet btn-sm cursor-pointer">
          <Upload className="size-4" />{pct !== null ? `Uploading ${Math.round(pct * 100)}%` : value ? "Replace" : "Choose file"}
          <input id={f.id} type="file" accept={accept} className="sr-only" disabled={pct !== null} onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(""); setPct(0);
            try {
              const r = await uploadFile(file, isPublic ? "public" : "private", setPct);
              setValue(asUrl ? r.url : r.id); setFileName(r.name);
            } catch (err) { setError((err as Error).message); }
            setPct(null);
          }} />
        </label>
        {value && <span className="min-w-0 truncate text-sm">{fileName}</span>}
        {value && <button type="button" className="text-xs text-red-700 hover:underline" onClick={() => { setValue(""); setFileName(""); }}>Remove</button>}
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs text-red-700">{error}</p>}
    </Wrap>
  );
}

export function PrintButton() {
  return <button type="button" className="btn btn-outline no-print" onClick={() => window.print()}>Print / Save as PDF</button>;
}
