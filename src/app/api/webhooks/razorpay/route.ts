import { assertWritable } from "@/lib/db";
import { errorResponse, sendQueuedMail } from "@/lib/http";
import { handleWebhook } from "@/lib/payments";

export async function POST(req: Request) {
  try {
    await assertWritable();
    const raw = await req.text();
    if (raw.length > 1_000_000) return new Response("Too large", { status: 413 });
    const result = await handleWebhook(raw, req.headers.get("x-razorpay-signature") ?? "", req.headers.get("x-razorpay-event-id") ?? "");
    sendQueuedMail();
    return Response.json({ result });
  } catch (err) { return errorResponse(err, "razorpay-webhook"); }
}
