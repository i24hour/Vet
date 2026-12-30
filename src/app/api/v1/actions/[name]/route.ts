import { actions } from "@/actions";
import { SESSION_DAYS, userFromToken } from "@/lib/auth";
import { assertWritable } from "@/lib/db";
import { AppError, forbidden } from "@/lib/errors";
import { assertSameOrigin, clientIp, errorResponse, requestToken, sendQueuedMail, sessionCookie } from "@/lib/http";
import { rateLimit } from "@/lib/monitor";
import { can } from "@/lib/rbac";

export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  try {
    assertSameOrigin(req);
    const act = Object.hasOwn(actions, name) ? actions[name] : undefined;
    if (!act) throw new AppError("Unknown action.", 404);
    const raw = await req.text();
    if (raw.length > 500_000) throw new AppError("Request too large.", 413);
    let body: unknown;
    try { body = raw ? JSON.parse(raw) : {}; } catch { throw new AppError("Invalid JSON."); }
    await assertWritable();
    const { token } = requestToken(req);
    const user = await userFromToken(token);
    if (act.access !== "public") {
      if (!user) throw new AppError("Please log in to continue.", 401);
      if (act.access !== "user" && !can(user.role, act.access)) throw forbidden();
    }
    const ip = clientIp(req);
    await rateLimit(`api:${user?.id ?? ip}`, 600, 300);
    const input = act.schema.parse(body);
    const headers = new Headers({ "cache-control": "no-store" });
    const result = await act.run(input, {
      user, ip, token, userAgent: req.headers.get("user-agent") ?? "",
      setSession: (t) => headers.append("set-cookie", t ? sessionCookie(t, SESSION_DAYS * 86400) : sessionCookie("", 0)),
    });
    if (!["test.save", "lesson.progress"].includes(name)) sendQueuedMail();
    return Response.json(result ?? { ok: true }, { headers });
  } catch (err) {
    return errorResponse(err, `action:${name}`);
  }
}
