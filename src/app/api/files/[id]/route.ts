import { db } from "@/lib/db";
import { isUuid } from "@/lib/access";
import { requestUser } from "@/lib/http";
import { canReadFile, checkFileSignature, presign, readRange, type StoredFile } from "@/lib/storage";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = isUuid(id) ? await db.one<StoredFile>("select * from files where id = $1 and status = 'ready'", [id]) : null;
  if (!f) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  let download = false;
  if (f.visibility === "private") {
    const user = await requestUser(req);
    const ok = (await checkFileSignature(id, user?.id ?? null, q.get("exp") ?? "", q.get("dl") ?? "0", q.get("sig") ?? "")) && (await canReadFile(user, f));
    if (!ok) return new Response("This link has expired or you do not have access.", { status: 403 });
    download = q.get("dl") === "1";
  }
  const inline = !download && /^(image|video|application\/pdf)/.test(f.mime);
  const disposition = `${inline ? "inline" : "attachment"}; filename="${f.name.replace(/"/g, "")}"`;
  const cache = f.visibility === "public" ? "public, max-age=86400" : "private, no-store";
  if (f.storage === "s3") {
    const url = presign("GET", f.storage_key, f.mime.startsWith("video") ? 4 * 3600 : 600, { "response-content-disposition": disposition, "response-content-type": f.mime });
    return new Response(null, { status: 302, headers: { location: url, "cache-control": f.visibility === "public" ? "public, max-age=300" : cache } });
  }
  const size = Number(f.size);
  const headers: Record<string, string> = { "content-type": f.mime, "content-disposition": disposition, "cache-control": cache, "accept-ranges": "bytes" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    let end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    end = Math.min(end, start + 4 * 1024 * 1024 - 1);
    start = Math.max(0, start);
    const buf = await readRange(id, start, end);
    return new Response(new Uint8Array(buf), { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(buf.length) } });
  }
  let offset = 0;
  const stream = new ReadableStream({
    async pull(c) {
      if (offset >= size) return c.close();
      const end = Math.min(size, offset + 2 * 1024 * 1024) - 1;
      c.enqueue(new Uint8Array(await readRange(id, offset, end)));
      offset = end + 1;
    },
  });
  return new Response(stream, { headers: { ...headers, "content-length": String(size) } });
}
