import { Markdown } from "../markdown";
import { PageHero } from "../ui";
import type { Settings } from "@/lib/settings";

export const contactLine = (s: Settings) =>
  [s.contact_email && `email ${s.contact_email}`, s.contact_phone && `call ${s.contact_phone}`].filter(Boolean).join(" or ") || "use our [contact form](/contact)";

export function Legal({ title, body }: { title: string; body: string }) {
  return (
    <>
      <PageHero eyebrow="Policies" title={title}><p className="text-base text-white/60">Last updated: 30 December 2026</p></PageHero>
      <div className="container-x max-w-3xl py-12 sm:py-16"><div className="panel sm:p-10"><Markdown text={body} /></div></div>
    </>
  );
}
