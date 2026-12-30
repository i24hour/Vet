export function rupees(paise: number): string {
  if (paise === 0) return "Free";
  return money(paise);
}

export function money(paise: number): string {
  const value = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function validity(days: number | null | undefined): string {
  if (!days) return "Lifetime access";
  if (days % 365 === 0) return days === 365 ? "12 months" : `${days / 365} years`;
  if (days % 30 === 0 && days >= 60) return `${days / 30} months`;
  return `${days} days`;
}

type D = Date | string | null | undefined;

export function date(d: D): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(d));
}

export function dateTime(d: D): string {
  if (!d) return "—";
  return (
    new Intl.DateTimeFormat("en-IN", {
      day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
    }).format(new Date(d)) + " IST"
  );
}

/** Value for <input type="datetime-local"> in IST. */
export function toLocalInput(d: D): string {
  if (!d) return "";
  return new Date(new Date(d).getTime() + 330 * 60000).toISOString().slice(0, 16);
}

export function duration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m ? `${m}m ${s}s` : `${s}s`;
}

export function lines(text: string | null | undefined): string[] {
  return (text ?? "").split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
}

export function label(value: string): string {
  const special: Record<string, string> = {
    follow_up: "Follow-up Required", super_admin: "Super Admin", previous_year: "Previous-year Practice",
    mock: "Full-length Mock", topic: "Topic-wise", subject: "Subject-wise", quiz: "Lesson Quiz", whatsapp: "WhatsApp", pdf: "PDF",
  };
  return special[value] ?? value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export function safePath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\r\n\t]/.test(next)) return fallback;
  return next;
}
