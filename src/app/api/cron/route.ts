import { env } from "@/lib/config";
import { safeEqual } from "@/lib/crypto";
import { assertWritable } from "@/lib/db";
import { runJobs } from "@/lib/jobs";
import { errorResponse } from "@/lib/http";

export const maxDuration = 60;
export async function GET(req: Request) {
  const secret = env("CRON_SECRET");
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });
  try { await assertWritable(); return Response.json(await runJobs()); } catch (err) { return errorResponse(err, "cron"); }
}
export const POST = GET;
