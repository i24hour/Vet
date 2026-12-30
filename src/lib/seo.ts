import credits from "@/content/image-credits.json";
import type { Metadata } from "next";
import { BRAND, env, siteUrl } from "./config";

export const hasSiteUrl = () => Boolean(env("APP_URL") || env("SITE_URL") || env("VERCEL_PROJECT_PRODUCTION_URL"));

export function meta(title: string, description: string, path: string, image?: string): Metadata {
  const desc = description.replace(/\s+/g, " ").slice(0, 160);
  return {
    title,
    description: desc,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | TOPICALLY`, description: desc, url: path, siteName: BRAND, type: "website", locale: "en_IN",
      ...(hasSiteUrl() ? { images: [image || "/og.jpg"] } : {}),
    },
  };
}
export { siteUrl };

export const altFor = (file: string, fallback = "") => credits.find((c) => c.file === file)?.alt ?? fallback;
