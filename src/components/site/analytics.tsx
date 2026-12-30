"use client";
import Script from "next/script";
import { useEffect, useState } from "react";

/** Google Analytics loads only after the visitor opts in. */
export function Analytics({ id }: { id: string }) {
  const [choice, setChoice] = useState<string | null>("pending");
  useEffect(() => setChoice(localStorage.getItem("analytics-consent")), []);
  const pick = (v: string) => { localStorage.setItem("analytics-consent", v); setChoice(v); };
  if (choice === "yes") {
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
        <Script id="ga">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}',{anonymize_ip:true});`}</Script>
      </>
    );
  }
  if (choice !== null) return null;
  return (
    <div className="card fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-2xl flex-wrap items-center gap-4 p-4 text-sm">
      <p className="flex-1 basis-60">We use optional analytics cookies to understand how the site is used. <a className="link" href="/privacy">Privacy Policy</a></p>
      <div className="flex gap-2"><button className="btn btn-quiet btn-sm" onClick={() => pick("no")}>Decline</button><button className="btn btn-primary btn-sm" onClick={() => pick("yes")}>Accept</button></div>
    </div>
  );
}
