import { db, type Db } from "./db";
import { env } from "./config";
import { AppError } from "./errors";

export async function logError(source: string, err: unknown, detail = "") {
  const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
  const stack = (detail || (err instanceof Error ? err.stack ?? "" : "")).slice(0, 4000);
  console.error(JSON.stringify({ level: "error", source, message, at: new Date().toISOString() }));
  try {
    await db.query("insert into error_logs (source, message, detail) values ($1, $2, $3)", [source, message, stack]);
  } catch {
    /* logging must never mask the original failure */
  }
  const hook = env("ERROR_WEBHOOK_URL");
  if (hook) {
    await fetch(hook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: `[TOPICALLY] ${source}: ${message}` }),
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined);
  }
}

export async function audit(
  actor: { id: string; email: string } | null,
  action: string,
  entity: string,
  entityId: string,
  detail: Record<string, unknown> = {},
  ip = "",
  q: Db = db,
) {
  await q.query(
    "insert into audit_logs (actor_id, actor_email, action, entity, entity_id, detail, ip) values ($1,$2,$3,$4,$5,$6::jsonb,$7)",
    [actor?.id ?? null, actor?.email ?? "system", action, entity, entityId, JSON.stringify(detail), ip],
  );
}

/** Fixed-window limiter stored in Postgres so it holds across server instances. */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const row = await db.one<{ count: number }>(
    `insert into rate_limits (key, count, window_start) values ($1, 1, now())
     on conflict (key) do update set
       count = case when rate_limits.window_start < now() - make_interval(secs => $2) then 1 else rate_limits.count + 1 end,
       window_start = case when rate_limits.window_start < now() - make_interval(secs => $2) then now() else rate_limits.window_start end
     returning count`,
    [key, windowSeconds],
  );
  if (row && row.count > limit) throw new AppError("Too many attempts. Please wait a few minutes and try again.", 429);
}
