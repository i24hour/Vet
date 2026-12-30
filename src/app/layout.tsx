import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "./globals.css";
import { Toaster } from "@/components/shell";
import { Analytics } from "@/components/site/analytics";
import { BRAND, env, siteUrl } from "@/lib/config";
import { hasSiteUrl } from "@/lib/seo";

const description = "Structured online courses, recorded lectures, study material and mock tests for BVSc & AH students, veterinary graduates and ICAR and UPSC aspirants.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${BRAND} | Learn. Practise. Prepare. Excel.`, template: "%s | TOPICALLY Academy" },
  description,
  applicationName: BRAND,
  openGraph: { siteName: BRAND, type: "website", locale: "en_IN", ...(hasSiteUrl() ? { images: [{ url: "/og.jpg", width: 1200, height: 630 }] } : {}) },
  verification: env("GOOGLE_SITE_VERIFICATION") ? { google: env("GOOGLE_SITE_VERIFICATION") } : undefined,
};
export const viewport: Viewport = { themeColor: "#101B2D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = /^G-[A-Z0-9]+$/.test(env("GA_MEASUREMENT_ID")) ? env("GA_MEASUREMENT_ID") : "";
  return (
    <html lang="en-IN">
      <head>
        {!hasSiteUrl() && (
          <>
            <meta property="og:image" content="/og.jpg" />
            <meta property="og:image:type" content="image/jpeg" />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
          </>
        )}
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        {children}
        <Toaster />
        {ga && <Analytics id={ga} />}
      </body>
    </html>
  );
}
