import { createHash, createHmac, randomUUID } from "node:crypto";
import { db } from "./db";
import type { User } from "./auth";
import { canAccessCourse, canAccessLesson, isUuid, lessonCourse } from "./access";
import { env, integrations } from "./config";
import { hmac, safeEqual, sha256 } from "./crypto";
import { AppError, forbidden, notFoundError } from "./errors";
import { can } from "./rbac";
import { appSecret } from "./settings";

export const CHUNK = 2 * 1024 * 1024;
const MB = 1024 * 1024;

export const ALLOWED: Record<string, { ext: string; max: number; image?: boolean }> = {
  "application/pdf": { ext: "pdf", max: 100 * MB },
  "image/jpeg": { ext: "jpg", max: 8 * MB, image: true },
  "image/png": { ext: "png", max: 8 * MB, image: true },
  "image/webp": { ext: "webp", max: 8 * MB, image: true },
  "video/mp4": { ext: "mp4", max: 2048 * MB },
  "video/webm": { ext: "webm", max: 2048 * MB },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { ext: "pptx", max: 100 * MB },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: "docx", max: 50 * MB },
  "application/vnd.ms-powerpoint": { ext: "ppt", max: 100 * MB },
};

export function sniff(mime: string, b: Buffer): boolean {
  const at = (o: number, s: string) => b.subarray(o, o + s.length).toString("latin1") === s;
  switch (mime) {
    case "application/pdf": return at(0, "%PDF-");
    case "image/jpeg": return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "image/png": return at(1, "PNG");
    case "image/webp": return at(0, "RIFF") && at(8, "WEBP");
    case "video/mp4": return at(4, "ftyp");
    case "video/webm": return b.readUInt32BE(0) === 0x1a45dfa3;
    case "application/vnd.ms-powerpoint": return b[0] === 0xd0 && b[1] === 0xcf;
    default: return at(0, "PK");
  }
}

// ---- S3-compatible storage (AWS S3, Cloudflare R2, Supabase Storage, MinIO) via SigV4 presigned URLs ----
const rfc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const mac = (k: string | Buffer, v: string) => createHmac("sha256", k).update(v).digest();

export function presign(method: string, key: string, expires = 600, extra: Record<string, string> = {}, headers: Record<string, string> = {}) {
  const region = env("S3_REGION") || "auto";
  const bucket = env("S3_BUCKET");
  const endpoint = env("S3_ENDPOINT") || `https://s3.${region}.amazonaws.com`;
  const u = new URL(endpoint);
  const path = `${u.pathname.replace(/\/$/, "")}/${rfc(bucket)}/${key.split("/").map(rfc).join("/")}`;
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = stamp.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;
  const h: Record<string, string> = { host: u.host, ...headers };
  const names = Object.keys(h).sort();
  const query: Record<string, string> = {
    ...extra, "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${env("S3_ACCESS_KEY_ID")}/${scope}`,
    "X-Amz-Date": stamp, "X-Amz-Expires": String(expires), "X-Amz-SignedHeaders": names.join(";"),
  };
  const qs = Object.keys(query).sort().map((k) => `${rfc(k)}=${rfc(query[k])}`).join("&");
  const canonical = [method, path, qs, names.map((n) => `${n}:${h[n]}\n`).join(""), names.join(";"), "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", stamp, scope, sha256(canonical)].join("\n");
  const k = mac(mac(mac(mac(`AWS4${env("S3_SECRET_ACCESS_KEY")}`, day), region), "s3"), "aws4_request");
  return `${u.origin}${path}?${qs}&X-Amz-Signature=${mac(k, toSign).toString("hex")}`;
}

export interface StoredFile { id: string; name: string; mime: string; size: number; storage: "s3" | "db"; storage_key: string; visibility: "public" | "private"; status: string; uploaded_by: string | null }

const dbLimit = () => (Number(env("DB_UPLOAD_MAX_MB")) || 50) * MB;

export async function beginUpload(user: User, i: { name: string; mime: string; size: number; visibility: "public" | "private" }) {
  const rule = ALLOWED[i.mime];
  if (!rule) throw new AppError("This file type is not allowed. Use PDF, JPG, PNG, WebP, MP4, WebM, PPTX or DOCX.");
  if (i.visibility === "public" && !rule.image) throw new AppError("Only images can be public.");
  const storage = integrations.s3() ? "s3" : "db";
  const max = storage === "s3" ? rule.max : Math.min(rule.max, dbLimit());
  if (i.size <= 0 || i.size > max) throw new AppError(`File must be smaller than ${Math.round(max / MB)} MB.`);
  const id = randomUUID();
  const key = `${i.visibility}/${new Date().toISOString().slice(0, 7)}/${id}.${rule.ext}`;
  const name = i.name.replace(/[^\w.\- ()]/g, "_").slice(0, 120) || `file.${rule.ext}`;
  await db.query("insert into files (id, name, mime, size, storage, storage_key, visibility, uploaded_by) values ($1,$2,$3,$4,$5,$6,$7,$8)", [id, name, i.mime, i.size, storage, key, i.visibility, user.id]);
  if (storage === "s3") return { id, storage, uploadUrl: presign("PUT", key, 3600, {}, { "content-type": i.mime, "content-length": String(i.size) }) };
  return { id, storage, chunkSize: CHUNK };
}

async function pendingUpload(user: User, id: string) {
  const f = isUuid(id) ? await db.one<StoredFile>("select * from files where id = $1 and uploaded_by = $2 and status = 'uploading'", [id, user.id]) : null;
  if (!f) throw notFoundError("Upload not found.");
  return f;
}

export async function putChunk(user: User, id: string, idx: number, data: Buffer) {
  const f = await pendingUpload(user, id);
  const count = Math.ceil(f.size / CHUNK);
  const expected = idx === count - 1 ? f.size - idx * CHUNK : CHUNK;
  if (f.storage !== "db" || !Number.isInteger(idx) || idx < 0 || idx >= count || data.length !== expected) throw new AppError("Invalid upload chunk.");
  if (idx === 0 && (data.length < 12 || !sniff(f.mime, data))) throw new AppError("The file contents do not match its type.");
  await db.query("insert into file_chunks (file_id, idx, data) values ($1,$2,$3) on conflict (file_id, idx) do update set data = excluded.data", [id, idx, data]);
}

export async function finishUpload(user: User, id: string) {
  const f = await pendingUpload(user, id);
  if (f.storage === "db") {
    const r = await db.one<{ n: number }>("select coalesce(sum(length(data)),0)::bigint as n from file_chunks where file_id = $1", [id]);
    if (Number(r?.n) !== Number(f.size)) throw new AppError("The upload is incomplete. Please try again.");
  } else {
    const res = await fetch(presign("GET", f.storage_key, 60), { headers: { range: "bytes=0-63" }, signal: AbortSignal.timeout(10000) });
    const head = Buffer.from(await res.arrayBuffer());
    const total = Number(res.headers.get("content-range")?.split("/")[1] ?? res.headers.get("content-length"));
    if (!res.ok || head.length < 12 || !sniff(f.mime, head) || total !== Number(f.size)) {
      await fetch(presign("DELETE", f.storage_key, 60)).catch(() => undefined);
      await db.query("delete from files where id = $1", [id]);
      throw new AppError("The uploaded file could not be verified.");
    }
  }
  await db.query("update files set status = 'ready' where id = $1", [id]);
  return { id, name: f.name, mime: f.mime, url: `/api/files/${id}` };
}

export async function assertAttachable(user: User, fileId: string) {
  const f = isUuid(fileId) ? await db.one<StoredFile>("select * from files where id = $1 and status = 'ready'", [fileId]) : null;
  if (!f) throw new AppError("Upload the file first.");
  if (f.uploaded_by !== user.id && !can(user.role, "courses")) throw forbidden();
  return f;
}

export async function canReadFile(user: User | null, f: StoredFile) {
  if (f.visibility === "public") return true;
  if (user && (f.uploaded_by === user.id || can(user.role, "courses"))) return true;
  const resources = await db.query<{ course_id: string; lesson_id: string | null }>("select course_id, lesson_id from resources where file_id = $1", [f.id]);
  const lessons = await db.query<{ id: string }>("select id from lessons where video_provider = 'file' and (video_ref = $1 or video_low_ref = $1)", [f.id]);
  for (const r of resources) if (!r.lesson_id && (await canAccessCourse(user, r.course_id))) return true;
  for (const lid of [...resources.map((r) => r.lesson_id).filter(Boolean) as string[], ...lessons.map((l) => l.id)]) {
    const l = await lessonCourse(lid);
    if (l && (await canAccessLesson(user, l))) return true;
  }
  return false;
}

/** Short-lived link bound to one user and one file. */
export async function signedFileUrl(fileId: string, userId: string | null, opts: { ttl?: number; download?: boolean } = {}) {
  const exp = Math.floor(Date.now() / 1000) + (opts.ttl ?? 900);
  const dl = opts.download ? "1" : "0";
  const sig = hmac(await appSecret(), `${fileId}.${userId ?? "anon"}.${exp}.${dl}`);
  return `/api/files/${fileId}?exp=${exp}&dl=${dl}&sig=${sig}`;
}

export async function checkFileSignature(fileId: string, userId: string | null, exp: string, dl: string, sig: string) {
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(hmac(await appSecret(), `${fileId}.${userId ?? "anon"}.${exp}.${dl}`), sig);
}

export async function readRange(fileId: string, start: number, end: number): Promise<Buffer> {
  const first = Math.floor(start / CHUNK), last = Math.floor(end / CHUNK);
  const rows = await db.query<{ data: Uint8Array }>("select data from file_chunks where file_id = $1 and idx between $2 and $3 order by idx", [fileId, first, last]);
  const buf = Buffer.concat(rows.map((r) => Buffer.from(r.data)));
  return buf.subarray(start - first * CHUNK, end - first * CHUNK + 1);
}

export type VideoSource = { kind: "embed"; src: string } | { kind: "file"; src: string; low?: string; mime: string };

export async function videoSource(lesson: { video_provider: string; video_ref: string; video_low_ref: string }, userId: string | null): Promise<VideoSource | null> {
  if (lesson.video_provider === "bunny" && lesson.video_ref) {
    if (!integrations.bunny()) return null;
    const expires = Math.floor(Date.now() / 1000) + 4 * 3600;
    const token = createHash("sha256").update(`${env("BUNNY_TOKEN_KEY")}${lesson.video_ref}${expires}`).digest("hex");
    return { kind: "embed", src: `https://iframe.mediadelivery.net/embed/${encodeURIComponent(env("BUNNY_LIBRARY_ID"))}/${encodeURIComponent(lesson.video_ref)}?token=${token}&expires=${expires}&rememberPosition=true` };
  }
  if (lesson.video_provider === "file" && isUuid(lesson.video_ref)) {
    const f = await db.one<{ mime: string }>("select mime from files where id = $1 and status = 'ready'", [lesson.video_ref]);
    if (!f) return null;
    const ttl = 4 * 3600;
    return {
      kind: "file", mime: f.mime, src: await signedFileUrl(lesson.video_ref, userId, { ttl }),
      low: isUuid(lesson.video_low_ref) ? await signedFileUrl(lesson.video_low_ref, userId, { ttl }) : undefined,
    };
  }
  return null;
}
