import { after } from "next/server";
import { ZodError } from "zod";
import { userFromToken, type SessionUser } from "./auth";
import { env, integrations, isProduction } from "./config";
import { runJobsIfDue } from "./jobs";
import { AppError } from "./errors";
import { logError } from "./monitor";
import { flushOutbox } from "./notify";

export const SESSION_COOKIE = "topically_session";

export function clientIp(req: Request) {
  const h = req.headers;
  return (h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0] || "unknown").trim().slice(0, 64);
}

export function readCookie(req: Request, name: string) {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export function requestToken(req: Request): { token?: string; bearer: boolean } {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return { token: auth.slice(7).trim(), bearer: true };
  return { token: readCookie(req, SESSION_COOKIE), bearer: false };
}

export const requestUser = (req: Request): Promise<SessionUser | null> => userFromToken(requestToken(req).token);

export function sessionCookie(token: string, maxAge: number) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isProduction() && !env("APP_URL").startsWith("http://") ? "; Secure" : ""}`;
}

/** CSRF defence based on Fetch Metadata, which survives reverse proxies that rewrite Host. */
export function assertSameOrigin(req: Request) {
  if (requestToken(req).bearer) return;
  const site = req.headers.get("sec-fetch-site");
  if (site) {
    if (site === "same-origin" || site === "none") return;
    throw new AppError("Cross-site request blocked.", 403);
  }
  const origin = req.headers.get("origin");
  if (!origin || origin === "null") throw new AppError("Cross-site request blocked.", 403);
  const allowed = [env("APP_URL"), env("SITE_URL")].filter(Boolean).map((u) => new URL(u).origin);
  if (allowed.length && !allowed.includes(origin)) throw new AppError("Cross-site request blocked.", 403);
}

export function sendQueuedMail() {
  after(() => flushOutbox().catch((err) => logError("outbox", err)));
  runBackgroundJobs();
}

export function runBackgroundJobs() {
  if (!integrations.cron()) after(() => runJobsIfDue().catch((err) => logError("jobs", err)));
}

export async function errorResponse(err: unknown, source: string) {
  if (err instanceof AppError) return Response.json({ error: err.message, fields: err.fields }, { status: err.status });
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of err.issues) fields[String(i.path[0] ?? "form")] ??= i.message;
    const [k, v] = Object.entries(fields)[0] ?? ["", "Invalid input"];
    return Response.json({ error: `${k && k !== "form" ? `${k.replace(/_/g, " ")}: ` : ""}${v}`, fields }, { status: 400 });
  }
  const code = (err as { code?: string })?.code;
  if (code === "23505") return Response.json({ error: "A record with the same name, code or URL already exists." }, { status: 409 });
  if (code === "23503") return Response.json({ error: "This record is linked to other data and cannot be changed that way." }, { status: 409 });
  if (code === "23514") return Response.json({ error: "One of the values is outside the allowed range." }, { status: 400 });
  await logError(source, err);
  return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
}
