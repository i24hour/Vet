"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { callAction } from "@/components/form";
import type { VideoSource } from "@/lib/storage";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function VideoPlayer({
  source, lessonId, startAt, email, canSave,
}: {
  source: VideoSource; lessonId: string; startAt: number; email: string | null; canSave: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const resumeAt = useRef(startAt);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState<"high" | "low">("high");
  const [mark, setMark] = useState({ x: 12, y: 18 });
  const save = (position?: number) => {
    if (!canSave) return;
    callAction("lesson.progress", { lessonId, ...(position != null ? { position: Math.floor(position) } : {}) }).catch(() => undefined);
  };

  useEffect(() => {
    const t = setInterval(() => {
      setMark({ x: 8 + Math.random() * 70, y: 10 + Math.random() * 70 });
    }, 7000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (source.kind !== "file") {
      if (!canSave) return;
      const t = setInterval(() => save(), 20000);
      return () => clearInterval(t);
    }
    const el = video.current;
    if (!el) return;
    const onMeta = () => { if (resumeAt.current > 0 && resumeAt.current < (el.duration || Infinity)) el.currentTime = resumeAt.current; };
    el.addEventListener("loadedmetadata", onMeta);
    const tick = setInterval(() => { if (!el.paused) save(el.currentTime); }, 15000);
    const onPause = () => { resumeAt.current = el.currentTime; save(el.currentTime); };
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onPause);
    return () => {
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onPause);
      clearInterval(tick);
    };
  }, [source, startAt, canSave, lessonId, quality]);

  useEffect(() => {
    if (video.current) video.current.playbackRate = speed;
  }, [speed, quality]);

  const src = source.kind === "file" ? (quality === "low" && source.low ? source.low : source.src) : "";

  let media: ReactNode;
  switch (source.kind) {
    case "embed":
      media = <iframe src={source.src} title="Lesson video" className="absolute inset-0 h-full w-full" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
      break;
    case "file":
      media = (
        <video
          ref={video}
          key={src}
          className="absolute inset-0 h-full w-full"
          controls
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          playsInline
          preload="metadata"
          onContextMenu={(e) => e.preventDefault()}
        >
          <source src={src} type={source.mime} />
        </video>
      );
      break;
    default: {
      const exhaustive: never = source;
      media = exhaustive;
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-navy shadow-card">
      <div className="relative aspect-video bg-black">
        {media}
        {email && (
          <span
            className="pointer-events-none absolute z-10 select-none text-[11px] font-medium tracking-wide text-white/35"
            style={{ left: `${mark.x}%`, top: `${mark.y}%`, transition: "left 6s linear, top 6s linear" }}
          >
            {email}
          </span>
        )}
      </div>
      {source.kind === "file" && (
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-4 py-3 text-sm text-white/80">
          <label className="flex items-center gap-2">
            Speed
            <select className="rounded border border-white/20 bg-navy px-2 py-1 text-white" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
            </select>
          </label>
          {source.low && (
            <label className="flex items-center gap-2">
              Quality
              <select className="rounded border border-white/20 bg-navy px-2 py-1 text-white" value={quality} onChange={(e) => {
                const el = video.current;
                const t = el?.currentTime ?? resumeAt.current;
                resumeAt.current = t;
                const paused = el?.paused ?? true;
                setQuality(e.target.value as "high" | "low");
                requestAnimationFrame(() => {
                  if (!video.current) return;
                  video.current.currentTime = t;
                  if (!paused) video.current.play().catch(() => undefined);
                });
              }}>
                <option value="high">Standard</option>
                <option value="low">Data saver</option>
              </select>
            </label>
          )}
        </div>
      )}
    </div>
  );
}
