import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ar } from "@/lib/ar";
import { dayKey } from "@/lib/words";

function fmt(s: number) {
  if (!Number.isFinite(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/** Bottom day-audio player (public/audio/dayNN.mp3) with Media Session so it keeps playing with the screen off. */
export default function DayPlayer({ day }: { day: number }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);
  const [time, setTime] = useState({ cur: 0, dur: 0 });
  const title = `${ar.dayAudio} · ${ar.day(day)}`;

  useEffect(() => {
    setMissing(false);
    setPlaying(false);
    setTime({ cur: 0, dur: 0 });
  }, [day]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const audio = ref.current;
    if (!audio) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: ar.appName,
      album: "Korean · 40 days",
      artwork: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    });
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
      try {
        navigator.mediaSession.setActionHandler(a, h);
      } catch {
        /* action not supported */
      }
    };
    set("play", () => void audio.play());
    set("pause", () => audio.pause());
    set("seekbackward", (d) => (audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset ?? 10))));
    set("seekforward", (d) => (audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + (d.seekOffset ?? 10))));
    set("seekto", (d) => {
      if (d.seekTime != null) audio.currentTime = d.seekTime;
    });
    return () => {
      (["play", "pause", "seekbackward", "seekforward", "seekto"] as const).forEach((a) => set(a, null));
    };
  }, [day, title]);

  const toggle = () => {
    const a = ref.current;
    if (!a || missing) return;
    if (a.paused) void a.play().catch(() => setMissing(true));
    else a.pause();
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 backdrop-blur" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5">
        <button
          type="button"
          onClick={toggle}
          disabled={missing}
          aria-label={playing ? ar.pause : ar.play}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
        >
          {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{missing ? ar.audioMissing : title}</p>
          <input
            type="range"
            dir="ltr"
            min={0}
            max={time.dur || 0}
            step={1}
            value={Math.min(time.cur, time.dur || 0)}
            disabled={missing || !time.dur}
            aria-label={title}
            onChange={(e) => {
              if (ref.current) ref.current.currentTime = Number(e.target.value);
            }}
            className="mt-1 h-1.5 w-full accent-primary"
          />
        </div>
        <span dir="ltr" className="w-16 shrink-0 text-end text-xs tabular-nums text-muted-foreground">
          {fmt(time.cur)}/{fmt(time.dur)}
        </span>
      </div>
      <audio
        ref={ref}
        key={day}
        src={`/audio/day${dayKey(day)}.mp3`}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setMissing(true)}
        onTimeUpdate={(e) => setTime({ cur: e.currentTarget.currentTime, dur: e.currentTarget.duration || 0 })}
        onLoadedMetadata={(e) => setTime({ cur: 0, dur: e.currentTarget.duration || 0 })}
      />
    </div>
  );
}
