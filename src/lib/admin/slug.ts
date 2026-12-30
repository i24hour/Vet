import { db } from "@/lib/db";
import { slugify } from "@/lib/format";

export async function uniqueSlug(table: "courses" | "articles", title: string, excludeId?: string | null) {
  const base = slugify(title) || (table === "courses" ? "course" : "article");
  const sql = table === "courses"
    ? "select id from courses where slug = $1 and ($2::uuid is null or id <> $2)"
    : "select id from articles where slug = $1 and ($2::uuid is null or id <> $2)";
  for (let i = 0; i < 80; i++) {
    const slug = i ? `${base}-${i + 1}` : base;
    const row = await db.one<{ id: string }>(sql, [slug, excludeId ?? null]);
    if (!row) return slug;
  }
  return `${base}-${Date.now()}`;
}
