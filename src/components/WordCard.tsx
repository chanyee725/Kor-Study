import { useRef, useState } from "react";
import SpeakButton from "@/components/SpeakButton";
import { ar } from "@/lib/ar";
import { useStore } from "@/lib/store";
import type { Word } from "@/lib/words";

const THRESHOLD = 90;

/** Classcard-style card. Swipe right = known, left = unknown (physical directions). */
export default function WordCard({ word, onSwipe }: { word: Word; onSwipe: (known: boolean) => void }) {
  const { showMeaning } = useStore();
  const [revealed, setRevealed] = useState(false);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const meaningVisible = showMeaning || revealed;

  const finish = (known: boolean) => {
    setLeaving(true);
    setDx(known ? 500 : -500);
    window.setTimeout(() => onSwipe(known), 160);
  };

  return (
    <div
      className="relative touch-pan-y select-none"
      style={{
        transform: `translateX(${dx}px) rotate(${dx / 30}deg)`,
        transition: start.current || !dx ? "none" : "transform 160ms ease-out, opacity 160ms",
        opacity: leaving ? 0 : 1,
      }}
      onPointerDown={(e) => {
        if (leaving) return;
        start.current = { x: e.clientX, y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s) return;
        const d = e.clientX - s.x;
        if (Math.abs(d) > 6) s.moved = true;
        setDx(d);
      }}
      onPointerUp={() => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        if (dx > THRESHOLD) finish(true);
        else if (dx < -THRESHOLD) finish(false);
        else {
          setDx(0);
          if (!s.moved) setRevealed((r) => !r);
        }
      }}
      onPointerCancel={() => {
        start.current = null;
        setDx(0);
      }}
    >
      {/* swipe feedback: tint only, no extra chrome */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{
          background: dx > 0 ? "var(--success)" : "var(--destructive)",
          opacity: Math.min(Math.abs(dx) / 400, 0.25),
        }}
      />
      <article className="flex min-h-[26rem] flex-col items-center rounded-xl border bg-card px-6 py-8 text-center shadow-sm">
        <div className="flex items-center gap-1">
          <SpeakButton text={word.korean} />
        </div>
        <h2 lang="ko" className="mt-2 text-5xl font-bold leading-tight text-primary break-keep">
          {word.korean}
        </h2>
        <p dir="ltr" className="mt-3 text-lg text-muted-foreground">
          {word.romanization}
        </p>
        <p className="mt-1 text-lg text-muted-foreground">{word.pronunciationAr}</p>

        <div className="mt-6 min-h-12 text-2xl font-medium">
          {meaningVisible ? word.meaningAr : <span className="text-base text-muted-foreground">{ar.tapToReveal}</span>}
        </div>

        <div className="mt-auto w-full border-t pt-5 text-start">
          <div className="flex items-start justify-between gap-2">
            <p lang="ko" className="text-base text-foreground/90">
              {word.exampleKo}
            </p>
            <SpeakButton text={word.exampleKo} className="-mt-1 shrink-0" />
          </div>
          {meaningVisible && <p className="mt-1 text-sm text-muted-foreground">{word.exampleAr}</p>}
        </div>
      </article>
    </div>
  );
}
