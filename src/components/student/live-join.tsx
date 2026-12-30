import { JOIN_EARLY_MIN } from "@/lib/learning";
import { dateTime } from "@/lib/format";

export function LiveJoin({
  id, startsAt, durationMinutes, status, hasLink, past,
}: {
  id: string; startsAt: Date | string; durationMinutes: number; status: string; hasLink: boolean; past?: boolean;
}) {
  if (status === "cancelled") return <span className="text-sm text-muted">Cancelled</span>;
  if (past) return <span className="text-sm text-muted">Ended {dateTime(startsAt)}</span>;
  const start = +new Date(startsAt);
  const now = Date.now();
  const opens = start - JOIN_EARLY_MIN * 60000;
  const closes = start + (durationMinutes + 30) * 60000;
  if (!hasLink) return <span className="text-sm text-muted">Meeting link not added yet</span>;
  if (now < opens) return <span className="text-sm text-muted">Join opens {JOIN_EARLY_MIN} minutes before start</span>;
  if (now > closes) return <span className="text-sm text-muted">This class has ended</span>;
  return <a href={`/api/live/${id}/join`} className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer">Join class</a>;
}
