import { AppError, forbidden } from "@/lib/errors";
import { assertSameOrigin, errorResponse, requestUser } from "@/lib/http";
import { can } from "@/lib/rbac";
import { CHUNK, finishUpload, putChunk } from "@/lib/storage";

async function staff(req: Request) {
  assertSameOrigin(req);
  const user = await requestUser(req);
  if (!user) throw new AppError("Please log in.", 401);
  if (!can(user.role, "content")) throw forbidden();
  return user;
}
type P = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: P) {
  try {
    const user = await staff(req);
    if (Number(req.headers.get("content-length") ?? 0) > CHUNK) throw new AppError("Chunk too large.", 413);
    await putChunk(user, (await params).id, Number(new URL(req.url).searchParams.get("idx")), Buffer.from(await req.arrayBuffer()));
    return Response.json({ ok: true });
  } catch (err) { return errorResponse(err, "upload"); }
}
export async function POST(req: Request, { params }: P) {
  try {
    return Response.json(await finishUpload(await staff(req), (await params).id));
  } catch (err) { return errorResponse(err, "upload"); }
}
