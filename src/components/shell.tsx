"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X, LogOut, ExternalLink, Bell } from "lucide-react";
import { ActionButton } from "./form";

export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; tone: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s.slice(-2), { id, ...(e as CustomEvent).detail }]);
      setTimeout(() => setItems((s) => s.filter((i) => i.id !== id)), 4500);
    };
    window.addEventListener("toast", on);
    return () => window.removeEventListener("toast", on);
  }, []);
  return (
    <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-center gap-2 sm:items-end">
      {items.map((i) => (
        <div key={i.id} className={`rise pointer-events-auto max-w-sm rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lift ${i.tone === "error" ? "bg-red-700" : "bg-navy"}`}>{i.message}</div>
      ))}
    </div>
  );
}

export interface NavItem { href: string; label: string; icon: ReactNode; count?: number; group?: string }

export function AppShell({ logo, nav, root, user, area, bell, children }: { logo: ReactNode; nav: NavItem[]; root: string; user: { name: string; sub: string }; area: string; bell?: { href: string; count: number }; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === root ? path === root : path === href || path.startsWith(href + "/"));
  const side = (
    <div className="on-dark flex h-full flex-col bg-navy text-white/75">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/" aria-label="TOPICALLY home">{logo}</Link>
        <button className="p-1 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <p className="px-6 pb-3 text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">{area}</p>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label={area}>
        {nav.map((n, i) => (
          <div key={n.href}>
            {n.group && n.group !== nav[i - 1]?.group && <p className="px-3 pt-5 pb-1.5 text-[11px] font-semibold tracking-wider text-white/40 uppercase">{n.group}</p>}
            <Link href={n.href} aria-current={active(n.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition [&_svg]:size-4.5 ${active(n.href) ? "bg-teal font-medium text-white" : "hover:bg-white/5 hover:text-white"}`}>
              {n.icon}<span className="flex-1">{n.label}</span>
              {!!n.count && <span className="rounded-full bg-gold px-2 text-xs font-semibold text-navy">{n.count}</span>}
            </Link>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-white/5 hover:text-white"><ExternalLink className="size-4.5" />View website</Link>
        <ActionButton action="auth.logout" className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-white/5 hover:text-white"><LogOut className="size-4.5" />Log out</ActionButton>
      </div>
    </div>
  );
  return (
    <div className="min-h-dvh lg:pl-68">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-68 lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">{side}</aside>
        </div>
      )}
      <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-8">
        <button className="-ml-1 rounded-md p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
        <span className="font-serif font-semibold tracking-[0.14em] text-navy lg:hidden">TOPICALLY</span>
        <div className="ml-auto flex items-center gap-4">
          {bell && (
            <Link href={bell.href} className="relative rounded-md p-2 text-muted hover:bg-mist" aria-label={`Notifications, ${bell.count} unread`}>
              <Bell className="size-5" />
              {bell.count > 0 && <span className="absolute top-1 right-1 size-2.5 rounded-full bg-gold ring-2 ring-white" />}
            </Link>
          )}
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-navy text-sm font-semibold text-gold">{user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
            <div className="hidden leading-tight sm:block"><p className="text-sm font-medium text-navy">{user.name}</p><p className="text-xs text-muted">{user.sub}</p></div>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-9">{children}</main>
    </div>
  );
}
