export function TrendChart({ points }: { points: { label: string; value: number }[] }) {
  if (!points.length) return null;
  const w = 900, h = 220, pad = 32;
  const max = 100;
  const step = points.length === 1 ? 0 : (w - pad * 2) / (points.length - 1);
  const coords = points.map((p, i) => {
    const x = points.length === 1 ? w / 2 : pad + i * step;
    const y = h - pad - (Math.max(0, Math.min(max, p.value)) / max) * (h - pad * 2);
    return { ...p, x, y };
  });
  const d = coords.map((c, i) => `${i ? "L" : "M"}${c.x},${c.y}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Score trend">
      {[0, 25, 50, 75, 100].map((n) => {
        const y = h - pad - (n / max) * (h - pad * 2);
        return (
          <g key={n}>
            <line x1={pad} x2={w - pad} y1={y} y2={y} stroke="#e2e7ee" />
            <text x={4} y={y + 4} className="fill-muted" fontSize="13">{n}</text>
          </g>
        );
      })}
      <path d={d} fill="none" stroke="#147d80" strokeWidth="2.5" />
      {coords.map((c) => (
        <g key={`${c.label}-${c.x}`}>
          <circle cx={c.x} cy={c.y} r="5" fill="#101b2d"><title>{`${c.label}: ${c.value}%`}</title></circle>
        </g>
      ))}
    </svg>
  );
}

export function SubjectBars({ rows }: { rows: { subject: string; pct: number; correct: number; total: number }[] }) {
  if (!rows.length) return null;
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.subject}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-navy">{r.subject}</span>
            <span className="text-muted">{r.pct}% · {r.correct}/{r.total}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-teal" style={{ width: `${Math.max(0, Math.min(100, r.pct))}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
