export type Search = Record<string, string | string[] | undefined>;

export const PAGE_SIZE = 25;

export function sp(search: Search, key: string): string {
  const v = search[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export function pageOf(search: Search, size = PAGE_SIZE) {
  const page = Math.max(1, Number(sp(search, "page")) || 1);
  return { page, size, offset: (page - 1) * size };
}

export function pagesFor(total: number, size = PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / size));
}

/** Escape LIKE wildcards so user search is treated as literal text. */
export function like(q: string) {
  return `%${q.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_")}%`;
}

export function qs(search: Search, patch: Record<string, string | number | undefined> = {}) {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s) out.set(k, s);
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === "") out.delete(k);
    else out.set(k, String(v));
  }
  const s = out.toString();
  return s ? `?${s}` : "";
}

/** Append a course-id restriction. `null` means every course. Empty list matches nothing. */
export function andCourses(ids: string[] | null, column: string, params: unknown[]): string {
  if (ids === null) return "true";
  params.push(ids);
  return `${column} = any($${params.length}::uuid[])`;
}

export function andManagedTests(ids: string[] | null, params: unknown[]): string {
  if (ids === null) return "true";
  params.push(ids);
  return `t.course_id is not null and t.course_id = any($${params.length}::uuid[])`;
}
