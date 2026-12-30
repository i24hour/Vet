import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [courses, articles] = await Promise.all([
    db.query("select slug, updated_at from courses where status = 'published'"),
    db.query("select slug, updated_at from articles where published"),
  ]);
  return [
    ...["", "/courses", "/about", "/contact", "/articles", "/register", "/privacy", "/terms", "/refund-policy"].map((p) => ({ url: base + p, priority: p ? 0.7 : 1 })),
    ...courses.map((c) => ({ url: `${base}/courses/${c.slug}`, lastModified: c.updated_at, priority: 0.9 })),
    ...articles.map((a) => ({ url: `${base}/articles/${a.slug}`, lastModified: a.updated_at, priority: 0.6 })),
  ];
}
