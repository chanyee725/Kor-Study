import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PlaybackSpeed } from '../types';

interface BottomPlayerBarProps {
  activeDay: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speed: PlaybackSpeed;
  hasPrevDay: boolean;
  hasNextDay: boolean;
  onTogglePlay: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onSeek: (time: number) => void;
  onCycleSpeed: () => void;
  onOpenDay: (day: number) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function BottomPlayerBar({
  activeDay,
  isPlaying,
  currentTime,
  duration,
  speed,
  hasPrevDay,
  hasNextDay,
  onTogglePlay,
  onPrevDay,
  onNextDay,
  onSeek,
  onCycleSpeed,
  onOpenDay,
}: BottomPlayerBarProps) {
  return (
    <aside
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      aria-label="مشغّل صوت اليوم"
    >
      <div className="mx-auto flex max-w-xl flex-col gap-1 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="flex min-w-0 flex-col text-start"
            onClick={() => onOpenDay(activeDay)}
          >
            <span className="truncate text-sm font-semibold">اليوم {activeDay}</span>
            <span className="truncate text-xs text-muted-foreground">تعلّم الكورية</span>
          </button>

          {/* Media controls and the timeline stay LTR in RTL layouts (Material bidi guidance) */}
          <div dir="ltr" className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="w-12 tabular-nums"
              onClick={onCycleSpeed}
              aria-label={`سرعة التشغيل ${speed}x`}
            >
              {speed}x
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={!hasPrevDay}
              onClick={onPrevDay}
              aria-label="اليوم السابق"
            >
              <SkipBack />
            </Button>
            <Button
              size="icon"
              className="rounded-full"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isPlaying ? <Pause /> : <Play />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={!hasNextDay}
              onClick={onNextDay}
              aria-label="اليوم التالي"
            >
              <SkipForward />
            </Button>
          </div>
        </div>

        <div dir="ltr" className="flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
          <span className="w-9">{formatTime(currentTime)}</span>
          <input
            type="range"
            className="h-1 flex-1 accent-primary"
            min={0}
            max={duration || 0}
            step={0.5}
            value={Math.min(currentTime, duration || 0)}
            aria-label="موضع التشغيل"
            onChange={(e) => onSeek(Number(e.target.value))}
          />
          <span className="w-9 text-right">{formatTime(duration)}</span>
        </div>
      </div>
    </aside>
  );
}
