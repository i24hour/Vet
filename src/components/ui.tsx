import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown, Inbox, type LucideIcon } from "lucide-react";
import { label } from "@/lib/format";

export function Logo({ light = true, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <svg viewBox="0 0 48 48" className="size-10 shrink-0" aria-hidden="true">
        <path d="M24 2.5 42 9v14.5C42 34 34.5 41.5 24 45.5 13.5 41.5 6 34 6 23.5V9z" fill={light ? "#263548" : "#101B2D"} stroke="#D9AD55" strokeWidth="1.6" />
        <path d="M15.5 14.5h17v3.2h-6.7V35h-3.6V17.7h-6.7z" fill="#fff" />
        <path d="M17 22.5h14M24 22.5" stroke="#D9AD55" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M14 27.5c2.6.2 4.6 1.6 5.6 4.2-2.8.1-4.9-1.4-5.6-4.2Zm20 0c-2.6.2-4.6 1.6-5.6 4.2 2.8.1 4.9-1.4 5.6-4.2Z" fill="#3fb0b2" />
      </svg>
      <span className="leading-none">
        <span className={`block font-serif text-[21px] font-semibold tracking-[0.16em] ${light ? "text-white" : "text-navy"}`}>TOPICALLY</span>
        {!compact && <span className={`mt-1.5 block text-[9.5px] font-medium tracking-[0.11em] uppercase ${light ? "text-gold" : "text-gold-dark"}`}>Veterinary &amp; Animal Science Academy</span>}
      </span>
    </span>
  );
}

const TONES: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-1 ring-red-200",
  teal: "bg-teal-soft text-teal-dark ring-1 ring-teal/20",
  gold: "bg-gold-soft text-gold-dark ring-1 ring-gold/40",
  gray: "bg-slate/5 text-muted ring-1 ring-line",
};
const STATUS_TONE: Record<string, string> = {
  successful: "green", active: "green", published: "green", converted: "green", sent: "green", open: "green", processed: "green",
  pending: "amber", follow_up: "amber", requested: "amber", processing: "amber", queued: "amber", upcoming: "amber", draft: "gray",
  failed: "red", suspended: "red", revoked: "red", cancelled: "red", rejected: "red", expired: "red",
  new: "teal", contacted: "teal", scheduled: "teal", refunded: "gold",
};
export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`badge ${TONES[tone]}`}>{children}</span>;
}
export const Status = ({ value }: { value: string }) => <Badge tone={STATUS_TONE[value] ?? "gray"}>{label(value)}</Badge>;

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-line ${className}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-teal transition-all duration-500" style={{ width: `${v}%` }} />
    </div>
  );
}

export function Empty({ title, children, action, icon: Icon = Inbox }: { title: string; children?: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-teal-soft text-teal"><Icon className="size-5" /></span>
      <p className="mt-4 font-semibold text-navy">{title}</p>
      {children && <p className="mt-1.5 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({ label: l, value, hint, icon: Icon, href }: { label: string; value: ReactNode; hint?: string; icon?: LucideIcon; href?: string }) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted">{l}</p>
        {Icon && <Icon className="size-4.5 shrink-0 text-teal" aria-hidden />}
      </div>
      <p className="mt-2 font-serif text-3xl font-semibold text-navy">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  return href ? <Link href={href} className="card block p-4 transition sm:p-5 hover:border-teal/40 hover:shadow-lift">{body}</Link> : <div className="card p-4 sm:p-5">{body}</div>;
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-7">
      {back && <Link href={back.href} className="link mb-3 inline-block text-sm">← {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "success" | "warn" | "error"; children: ReactNode }) {
  const t = { info: "border-teal/25 bg-teal-soft text-teal-dark", success: "border-emerald-200 bg-emerald-50 text-emerald-800", warn: "border-gold/50 bg-gold-soft text-[#6f4f17]", error: "border-red-200 bg-red-50 text-red-800" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${t}`}>{children}</div>;
}

export function Accordion({ title, children, open, meta }: { title: ReactNode; children: ReactNode; open?: boolean; meta?: ReactNode }) {
  return (
    <details open={open} className="group border-b border-line last:border-b-0">
      <summary className="flex items-center justify-between gap-4 py-4 font-medium text-navy transition hover:text-teal-dark">
        <span>{title}</span>
        <span className="flex shrink-0 items-center gap-3 text-sm font-normal text-muted">{meta}<ChevronDown className="chev size-4 transition-transform" /></span>
      </summary>
      <div className="pb-5 text-[15px] leading-relaxed text-muted">{children}</div>
    </details>
  );
}

export function SectionHead({ eyebrow, title, children, center, action }: { eyebrow: string; title: string; children?: ReactNode; center?: boolean; action?: ReactNode }) {
  return (
    <div className={`mb-10 flex flex-wrap items-end justify-between gap-5 sm:mb-12 ${center ? "justify-center text-center" : ""}`}>
      <div className={`max-w-2xl ${center ? "mx-auto" : ""}`}>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="h-section">{title}</h2>
        {children && <p className="mt-4 text-[17px] leading-relaxed opacity-80">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHero({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="on-dark grid-lines border-b border-white/10 bg-navy py-14 text-white/80 sm:py-20">
      <div className="container-x rise">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-lg leading-relaxed">{children}</div>}
      </div>
    </section>
  );
}
