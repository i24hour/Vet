"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/courses?category=Exam+Preparation", label: "Exam Preparation" },
  { href: "/articles", label: "Articles" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header({ logo, account }: { logo: ReactNode; account: { href: string; label: string } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const isActive = (h: string) => (h === "/" ? path === "/" : !h.includes("?") && path.startsWith(h));
  const cta = account ? (
    <Link href={account.href} className="btn btn-primary">{account.label}</Link>
  ) : (
    <>
      <Link href="/login" className="btn btn-ghost">Student Login</Link>
      <Link href="/register" className="btn btn-primary">Register Now</Link>
    </>
  );
  return (
    <header className="on-dark sticky top-0 z-40 border-b border-white/10 bg-navy/97 backdrop-blur">
      <div className="container-x flex h-18 items-center justify-between gap-4">
        <Link href="/" aria-label="TOPICALLY Veterinary & Animal Science Academy home" className="shrink-0 max-[380px]:scale-90 max-[380px]:origin-left">{logo}</Link>
        <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined}
              className={`relative px-3 py-2 text-sm font-medium whitespace-nowrap transition ${isActive(n.href) ? "text-white after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:bg-gold" : "text-white/75 hover:text-white"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 xl:flex [&>a]:min-h-10 [&>a]:px-4">{cta}</div>
        <button className="rounded-md p-2 text-white xl:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-white/10 bg-navy xl:hidden">
          <div className="container-x py-4">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`block border-b border-white/5 py-3.5 font-medium ${isActive(n.href) ? "text-gold" : "text-white/85"}`}>{n.label}</Link>
            ))}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">{cta}</div>
          </div>
        </nav>
      )}
    </header>
  );
}
