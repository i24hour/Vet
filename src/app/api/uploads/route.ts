import { z } from "zod";
import { AppError, forbidden } from "@/lib/errors";
import { assertSameOrigin, errorResponse, requestUser } from "@/lib/http";
import { rateLimit } from "@/lib/monitor";
import { can } from "@/lib/rbac";
import { beginUpload } from "@/lib/storage";

const schema = z.object({ name: z.string().min(1).max(300), mime: z.string().max(120), size: z.number().int().positive(), visibility: z.enum(["public", "private"]) });

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requestUser(req);
    if (!user) throw new AppError("Please log in.", 401);
    if (!can(user.role, "content")) throw forbidden();
    await rateLimit(`upload:${user.id}`, 200, 3600);
    return Response.json(await beginUpload(user, schema.parse(await req.json())));
  } catch (err) { return errorResponse(err, "upload"); }
}
