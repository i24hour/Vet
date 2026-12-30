import Link from "next/link";
import type { ReactNode } from "react";

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pagination">
      <p className="text-muted">Page {page} of {pages}</p>
      <div className="flex gap-2">
        {page > 1 ? <Link href={href(page - 1)} className="btn btn-quiet btn-sm">Previous</Link> : <span className="btn btn-quiet btn-sm opacity-50">Previous</span>}
        {page < pages ? <Link href={href(page + 1)} className="btn btn-quiet btn-sm">Next</Link> : <span className="btn btn-quiet btn-sm opacity-50">Next</span>}
      </div>
    </nav>
  );
}

export function FilterBar({ children, resetHref }: { children: ReactNode; resetHref: string }) {
  return (
    <form method="get" className="panel mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {children}
      <div className="flex items-end gap-2">
        <button type="submit" className="btn btn-primary btn-sm">Apply</button>
        <Link href={resetHref} className="btn btn-quiet btn-sm">Reset</Link>
      </div>
    </form>
  );
}

export function FilterField({ label, name, defaultValue, type = "text", placeholder }: { label: string; name: string; defaultValue?: string; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} />
    </label>
  );
}

export function FilterSelect({ label, name, defaultValue, options, placeholder = "All" }: { label: string; name: string; defaultValue?: string; options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={defaultValue ?? ""}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function FormSection({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  return (
    <section className="panel space-y-4">
      <div>
        <h2 className="panel-title">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function TableCard({ children }: { children: ReactNode }) {
  return <div className="card table-wrap">{children}</div>;
}
