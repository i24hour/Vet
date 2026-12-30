import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/checkout", "/learn", "/exam", "/api", "/certificates", "/dev-mailbox"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
