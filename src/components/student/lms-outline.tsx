"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, Lock, Menu } from "lucide-react";
import type { Module } from "@/lib/learning";

export function LmsOutline({
  slug, modules, currentId, lockedIds,
}: {
  slug: string; modules: Module[]; currentId: string; lockedIds: string[];
}) {
  const [open, setOpen] = useState(false);
  const locked = new Set(lockedIds);
  const body = (
    <nav aria-label="Course outline" className="space-y-4">
      {modules.map((m) => (
        <div key={m.id}>
          <p className="px-1 text-xs font-semibold tracking-wider text-muted uppercase">{m.title}</p>
          {m.chapters.map((c) => (
            <details key={c.id} open className="mt-2">
              <summary className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-navy">
                {c.title}<ChevronDown className="chev size-4 text-muted" />
              </summary>
              <ul className="mt-1 space-y-0.5">
                {c.lessons.map((l) => {
                  const isLocked = locked.has(l.id);
                  const current = l.id === currentId;
                  return (
                    <li key={l.id}>
                      <Link
                        href={`/learn/${slug}/${l.id}`}
                        className={`flex items-start gap-2 rounded-md px-2 py-2 text-sm ${current ? "bg-teal-soft font-medium text-teal-dark" : "text-slate hover:bg-mist"}`}
                      >
                        {l.completed ? <Check className="mt-0.5 size-4 shrink-0 text-teal" /> : isLocked ? <Lock className="mt-0.5 size-4 shrink-0 text-muted" /> : <span className="mt-1 size-2 shrink-0 rounded-full bg-line" />}
                        <span className="min-w-0">
                          {l.title}
                          {l.is_preview && <span className="ml-2 text-[11px] text-gold-dark">Preview</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      ))}
    </nav>
  );
  return (
    <>
      <button type="button" className="btn btn-quiet mb-4 w-full lg:hidden" onClick={() => setOpen((v) => !v)}>
        <Menu className="size-4" />{open ? "Hide course outline" : "Show course outline"}
      </button>
      <aside className={`${open ? "block" : "hidden"} card mb-6 max-h-[70dvh] overflow-y-auto p-4 lg:mb-0 lg:block lg:max-h-[calc(100dvh-8rem)] lg:sticky lg:top-24`}>
        {body}
      </aside>
    </>
  );
}
