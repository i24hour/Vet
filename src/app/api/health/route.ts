import { db, isReadOnly } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await db.query("select 1");
    if (await isReadOnly()) return Response.json({ status: "read-only" }, { status: 503 });
    return Response.json({ status: "ok" });
  }
  catch { return Response.json({ status: "unavailable" }, { status: 503 }); }
}
