import { AppError } from "./errors";
import { logError } from "./monitor";

export async function errorPage(err: unknown) {
  const known = err instanceof AppError;
  if (!known) await logError("route", err);
  const msg = (known ? err.message : "Something went wrong. Please try again.").replace(/[<>&]/g, "");
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>TOPICALLY</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#101B2D;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px"><div><p style="letter-spacing:4px;color:#D9AD55;font-weight:600">TOPICALLY</p><p style="font-size:20px;max-width:420px">${msg}</p><a href="/dashboard" style="display:inline-block;margin-top:12px;background:#147D80;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none">Back to dashboard</a></div>`,
    { status: known ? err.status : 500, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
