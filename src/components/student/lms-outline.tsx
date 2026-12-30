"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, Lock, Menu } from "lucide-react";
import type { Module } from "@/lib/learning";

export function LmsOutline({
  slug, modules, currentId, lockedIds, showPreview = true,
}: {
  slug: string; modules: Module[]; currentId: string; lockedIds: string[]; showPreview?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const locked = new Set(lockedIds);
  return (
    <div className="min-w-0">
      <button type="button" aria-expanded={open} className="btn btn-quiet w-full lg:hidden" onClick={() => setOpen((v) => !v)}>
        <Menu className="size-4" />{open ? "Hide course outline" : "Show course outline"}
      </button>
      <aside className={`${open ? "block" : "hidden"} card mt-3 max-h-[70dvh] overflow-y-auto p-4 lg:sticky lg:top-6 lg:mt-0 lg:block lg:max-h-[calc(100dvh-3rem)]`}>
        <nav aria-label="Course outline" className="space-y-5">
          {modules.filter((m) => m.chapters.some((c) => c.lessons.length)).map((m) => (
            <div key={m.id}>
              <p className="px-2 text-xs font-semibold tracking-wider text-muted uppercase">{m.title}</p>
              {m.chapters.filter((c) => c.lessons.length).map((c) => {
                const list = (
                  <ul className="mt-1.5 space-y-0.5">
                    {c.lessons.map((l) => {
                      const current = l.id === currentId;
                      return (
                        <li key={l.id}>
                          <Link
                            href={`/learn/${slug}/${l.id}`}
                            aria-current={current ? "page" : undefined}
                            onClick={() => setOpen(false)}
                            className={`flex items-start gap-2 rounded-md px-2 py-2 text-sm ${current ? "bg-teal-soft font-medium text-teal-dark" : "text-slate hover:bg-mist"}`}
                          >
                            {l.completed ? <Check className="mt-0.5 size-4 shrink-0 text-teal" /> : locked.has(l.id) ? <Lock className="mt-0.5 size-4 shrink-0 text-muted" /> : <span className="grid h-5 w-4 shrink-0 place-items-center"><span className="size-2 rounded-full border border-muted/60" /></span>}
                            <span className="min-w-0">
                              {l.title}
                              {showPreview && l.is_preview && <span className="ml-2 text-[11px] text-gold-dark">Preview</span>}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                );
                if (c.lessons.length === 1 || c.title.toLowerCase() === c.lessons[0].title.toLowerCase()) return <div key={c.id}>{list}</div>;
                return (
                  <details key={c.id} open className="mt-2">
                    <summary className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-navy">
                      {c.title}<ChevronDown className="chev size-4 shrink-0 text-muted" />
                    </summary>
                    {list}
                  </details>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </div>
  );
}
