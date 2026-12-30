import { isUuid } from "@/lib/access";
import { AppError, notFoundError } from "@/lib/errors";
import { errorPage } from "@/lib/error-page";
import { requestUser } from "@/lib/http";
import { joinLink } from "@/lib/learning";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requestUser(req);
    if (!user) throw new AppError("Please log in to join this class.", 401);
    if (!isUuid(id)) throw notFoundError();
    return new Response(null, { status: 302, headers: { location: await joinLink(user, id), "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  } catch (err) { return errorPage(err); }
}
