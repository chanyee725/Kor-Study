import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, EyeOff, Pause, Play, Settings, Volume2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { HideTarget, PlaybackSpeed, StudyMode, WordItem } from '../types';

interface StudyViewProps {
  title: string;
  words: WordItem[];
  dayAudioUrl?: string;
  isDayAudioPlaying: boolean;
  studiedSet: Set<string>;
  wrongSet: Set<string>;
  speed: PlaybackSpeed;
  hide: HideTarget;
  index: number;
  onIndexChange: (index: number) => void;
  mode: StudyMode;
  onModeChange: (mode: StudyMode) => void;
  /** Called once the learn pass reaches the end of the words */
  onLearnComplete?: () => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
  onChangeHide: (hide: HideTarget) => void;
  onToggleDayAudio?: () => void;
  onPauseDayAudio: () => void;
  onMarkKnown: (word: WordItem) => void;
  onMarkUnknown: (word: WordItem) => void;
  onGoQuiz: () => void;
  onGoWrongQuiz?: () => void;
  onBack: () => void;
}

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.25];
const HIDE_OPTIONS: { value: HideTarget; label: string }[] = [
  { value: 'none', label: 'لا شيء' },
  { value: 'meaning', label: 'المعنى' },
  { value: 'word', label: 'الكلمة' },
];
const SWIPE_THRESHOLD = 72;

export function StudyView({
  title,
  words,
  dayAudioUrl,
  isDayAudioPlaying,
  studiedSet,
  wrongSet,
  speed,
  hide,
  index,
  onIndexChange,
  mode,
  onModeChange,
  onLearnComplete,
  onChangeSpeed,
  onChangeHide,
  onToggleDayAudio,
  onPauseDayAudio,
  onMarkKnown,
  onMarkUnknown,
  onGoQuiz,
  onGoWrongQuiz,
  onBack,
}: StudyViewProps) {
  const [revealed, setRevealed] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const [wordPlaying, setWordPlaying] = useState(false);

  const isCompleted = words.length > 0 && index >= words.length;
  const currentWord = !isCompleted ? words[index] : undefined;

  const knownCount = words.filter((w) => studiedSet.has(w.id)).length;
  const unknownCount = words.filter((w) => wrongSet.has(w.id)).length;

  const learning = mode === 'learn';

  useEffect(() => {
    setRevealed(false);
  }, [index, hide]);

  useEffect(() => {
    if (learning && isCompleted) onLearnComplete?.();
  }, [learning, isCompleted, onLearnComplete]);

  useEffect(() => {
    if (wordAudioRef.current) {
      wordAudioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Moving to another card stops the previous card's pronunciation.
  const currentWordId = currentWord?.id;
  useEffect(() => {
    wordAudioRef.current?.pause();
    setWordPlaying(false);
  }, [currentWordId]);

  useEffect(() => {
    return () => {
      wordAudioRef.current?.pause();
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const speakText = useCallback(
    (text: string, onEnd?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        onEnd?.();
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ko-KR';
      utter.rate = speed;
      utter.onend = () => onEnd?.();
      utter.onerror = () => onEnd?.();
      window.speechSynthesis.speak(utter);
    },
    [speed],
  );

  const playWordAudio = useCallback(() => {
    if (!currentWord) return;
    onPauseDayAudio();
    if (!currentWord.audioUrl) {
      setWordPlaying(true);
      speakText(currentWord.word, () => setWordPlaying(false));
      return;
    }
    if (!wordAudioRef.current) {
      wordAudioRef.current = new Audio();
    }
    const audio = wordAudioRef.current;
    audio.src = currentWord.audioUrl;
    audio.playbackRate = speed;
    audio.onplay = () => setWordPlaying(true);
    audio.onended = () => setWordPlaying(false);
    audio.onerror = () => setWordPlaying(false);
    void audio.play().catch(() => setWordPlaying(false));
  }, [currentWord, speed, speakText, onPauseDayAudio]);

  const playExampleAudio = useCallback(() => {
    if (!currentWord?.example) return;
    onPauseDayAudio();
    // The example shares the word audio element; clear the word's "playing" label.
    setWordPlaying(false);
    if (!currentWord.exampleAudioUrl) {
      speakText(currentWord.example);
      return;
    }
    if (!wordAudioRef.current) {
      wordAudioRef.current = new Audio();
    }
    const audio = wordAudioRef.current;
    audio.src = currentWord.exampleAudioUrl;
    audio.playbackRate = speed;
    audio.onplay = null;
    audio.onended = null;
    audio.onerror = null;
    void audio.play().catch(() => speakText(currentWord.example));
  }, [currentWord, speed, speakText, onPauseDayAudio]);

  const commitChoice = useCallback(
    (direction: 'left' | 'right') => {
      if (!currentWord || exitDirection !== null) return;
      // RTL (mirror of the LTR template): in learn mode the card flies right to the next word
      // and left back to the previous one; in check mode left = known, right = unknown.
      const step = learning ? (direction === 'right' ? 1 : -1) : 1;
      if (learning && index + step < 0) {
        setIsDragging(false);
        setDragX(0);
        return;
      }
      if (!learning) {
        if (direction === 'left') {
          onMarkKnown(currentWord);
        } else {
          onMarkUnknown(currentWord);
        }
      }
      setExitDirection(direction);
      setIsDragging(false);
      setDragX(direction === 'right' ? 280 : -280);

      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
      advanceTimerRef.current = window.setTimeout(() => {
        onIndexChange(index + step);
        setRevealed(false);
        setDragX(0);
        setExitDirection(null);
      }, 150);
    },
    [currentWord, exitDirection, index, learning, onIndexChange, onMarkKnown, onMarkUnknown],
  );

  const handleMarkKnown = useCallback(() => {
    commitChoice('left');
  }, [commitChoice]);

  const handleMarkUnknown = useCallback(() => {
    commitChoice('right');
  }, [commitChoice]);

  const goNext = useCallback(() => commitChoice('right'), [commitChoice]);
  const goPrev = useCallback(() => commitChoice('left'), [commitChoice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (currentWord) {
          playWordAudio();
        } else if (dayAudioUrl && onToggleDayAudio) {
          onToggleDayAudio();
        }
      } else if (e.key === 'Enter') {
        if (!currentWord || hide === 'none') return;
        // Let Enter still press a focused button (reveal, mode tabs, …)
        if ((e.target as HTMLElement | null)?.closest('button, [role="tab"]')) return;
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (e.code === 'KeyH' || e.key === 'h' || e.key === 'H') {
        // e.code also matches the H key on an Arabic keyboard layout
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        const i = HIDE_OPTIONS.findIndex((o) => o.value === hide);
        onChangeHide(HIDE_OPTIONS[(i + 1) % HIDE_OPTIONS.length].value);
      } else if (e.key === 'ArrowLeft') {
        // RTL: left is forward (next / known)
        e.preventDefault();
        if (learning) goNext();
        else handleMarkKnown();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (learning) goPrev();
        else handleMarkUnknown();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentWord,
    dayAudioUrl,
    onToggleDayAudio,
    playWordAudio,
    handleMarkKnown,
    handleMarkUnknown,
    learning,
    goNext,
    goPrev,
    hide,
    onChangeHide,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitDirection !== null) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, active: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || exitDirection !== null) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!start.active) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        start.active = true;
        setIsDragging(true);
      } else if (Math.abs(dy) > 14) {
        dragStartRef.current = null;
        return;
      } else {
        return;
      }
    }

    setDragX(dx);
  };

  const handlePointerUp = () => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;

    if (!start.active) {
      setIsDragging(false);
      setDragX(0);
      return;
    }

    if (dragX >= SWIPE_THRESHOLD) {
      commitChoice('right');
    } else if (dragX <= -SWIPE_THRESHOLD) {
      commitChoice('left');
    } else {
      setIsDragging(false);
      setDragX(0);
    }
  };

  const restartStudy = () => {
    onIndexChange(0);
    setRevealed(false);
    setDragX(0);
    setIsDragging(false);
    setExitDirection(null);
  };

  const topBar = (
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="rtl:-scale-x-100" /> القائمة
      </Button>
      <h2 className="truncate text-base font-semibold">{title}</h2>
      <div className="flex items-center gap-1">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="إعدادات الدراسة">
              <Settings />
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="mx-auto max-w-xl rounded-t-xl">
            <SheetHeader>
              <SheetTitle>إعدادات الدراسة</SheetTitle>
              <SheetDescription>غيّر طريقة عرض البطاقة وسرعة التشغيل.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-4 px-4 pb-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">سرعة التشغيل</span>
                <Tabs
                  value={String(speed)}
                  onValueChange={(v) => onChangeSpeed(Number(v) as PlaybackSpeed)}
                >
                  <TabsList>
                    {SPEEDS.map((sp) => (
                      <TabsTrigger key={sp} value={String(sp)}>
                        {sp}x
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
              {dayAudioUrl && onToggleDayAudio && (
                <Button variant="outline" onClick={onToggleDayAudio}>
                  {isDayAudioPlaying ? <Pause /> : <Play />}
                  {isDayAudioPlaying ? 'إيقاف صوت اليوم' : 'تشغيل صوت اليوم'}
                </Button>
              )}
            </div>
          </SheetContent>
        </Sheet>
        <Button variant="secondary" size="sm" onClick={onGoQuiz}>
          اختبار
        </Button>
      </div>
    </div>
  );

  if (words.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {topBar}
        <Card>
          <CardContent className="text-center text-sm text-muted-foreground">
            لا توجد كلمات للدراسة.
          </CardContent>
        </Card>
      </div>
    );
  }

  const progressCurrent = isCompleted ? words.length : index + 1;
  const progressPct = Math.round((progressCurrent / words.length) * 100);
  const swipeHint = dragX > 24 ? 'right' : dragX < -24 ? 'left' : null;
  const meaningVisible = hide !== 'meaning' || revealed;
  const wordVisible = hide !== 'word' || revealed;

  return (
    <div className="flex flex-col gap-3">
      {topBar}

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium tabular-nums">
            {progressCurrent} / {words.length}
          </span>
          <Tabs value={mode} onValueChange={(v) => onModeChange(v as StudyMode)}>
            <TabsList>
              <TabsTrigger value="learn">تعلّم</TabsTrigger>
              <TabsTrigger value="check">تحقّق</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {!learning && (
          <div className="flex justify-end gap-1.5">
            <Badge variant="outline" className="border-success/40 text-success">
              أعرفها {knownCount}
            </Badge>
            <Badge variant="outline" className="border-destructive/40 text-destructive">
              لا أعرفها {unknownCount}
            </Badge>
          </div>
        )}
        <Progress value={progressPct} />
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">إخفاء</span>
          <Tabs value={hide} onValueChange={(v) => onChangeHide(v as HideTarget)}>
            <TabsList aria-label="إخفاء">
              {HIDE_OPTIONS.map((o) => (
                <TabsTrigger key={o.value} value={o.value} className="px-3">
                  {o.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {isCompleted && learning ? (
        <Card className="items-center py-8 text-center">
          <CardContent className="flex flex-col items-center gap-5">
            <h2 className="text-xl font-semibold">أنهيت جولة كاملة في {title}!</h2>
            <p className="text-sm text-muted-foreground">
              الآن تحقّق مما حفظته: أعرفها / لا أعرفها.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => onModeChange('check')}>ابدأ التحقّق</Button>
              <Button variant="secondary" onClick={restartStudy}>
                جولة أخرى
              </Button>
              <Button variant="ghost" onClick={onBack}>
                إلى القائمة
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : isCompleted ? (
        <Card className="items-center py-8 text-center">
          <CardContent className="flex flex-col items-center gap-5">
            <h2 className="text-xl font-semibold">أكملت {title}!</h2>
            <div className="flex gap-3">
              <div className="rounded-lg bg-muted px-5 py-3 text-success">
                <p className="text-xs">أعرفها</p>
                <p className="text-2xl font-semibold tabular-nums">{knownCount}</p>
              </div>
              <div className="rounded-lg bg-muted px-5 py-3 text-destructive">
                <p className="text-xs">لا أعرفها</p>
                <p className="text-2xl font-semibold tabular-nums">{unknownCount}</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" onClick={restartStudy}>
                من البداية
              </Button>
              {unknownCount > 0 && onGoWrongQuiz && (
                <Button onClick={onGoWrongQuiz}>اختبار الأخطاء ({unknownCount})</Button>
              )}
              <Button variant="ghost" onClick={onBack}>
                إلى القائمة
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        currentWord && (
          <>
            <Card
              className={cn(
                'relative min-h-[22rem] touch-pan-y select-none justify-center gap-6 py-8 text-center',
                !isDragging && 'transition-[transform,opacity] duration-200',
                !learning && swipeHint === 'left' && 'ring-2 ring-success',
                !learning && swipeHint === 'right' && 'ring-2 ring-destructive',
                learning && swipeHint && 'ring-2 ring-primary',
              )}
              style={{
                transform: `translateX(${dragX}px) rotate(${dragX * 0.035}deg)`,
                opacity: exitDirection ? 0.25 : 1,
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              {swipeHint && (
                <Badge
                  className={cn(
                    'absolute top-3',
                    learning
                      ? swipeHint === 'right'
                        ? 'right-3 bg-primary text-primary-foreground'
                        : 'left-3 bg-primary text-primary-foreground'
                      : swipeHint === 'right'
                        ? 'right-3 bg-destructive text-background'
                        : 'left-3 bg-success text-background',
                  )}
                >
                  {learning
                    ? swipeHint === 'right'
                      ? 'التالي'
                      : 'السابق'
                    : swipeHint === 'right'
                      ? 'لا أعرفها'
                      : 'أعرفها'}
                </Badge>
              )}

              <CardContent className="flex flex-col items-center gap-3">
                {wordVisible ? (
                  <h1
                    lang="ko"
                    dir="ltr"
                    className={cn(
                      'break-words font-bold tracking-tight',
                      // Korean headwords can hold several senses ("지원자, 신청자")
                      currentWord.word.length > 9
                        ? 'text-3xl'
                        : currentWord.word.length > 5
                          ? 'text-4xl'
                          : 'text-5xl',
                    )}
                  >
                    {currentWord.word}
                  </h1>
                ) : (
                  <Button
                    variant="outline"
                    className="h-16 w-full border-dashed text-muted-foreground"
                    onClick={() => setRevealed(true)}
                  >
                    المس لإظهار الكلمة
                  </Button>
                )}
                {/* the Arabic-letter pronunciation and romanization give the hidden word away */}
                {wordVisible && (currentWord.romanization || currentWord.pronunciation) && (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    {currentWord.pronunciation && <span>{currentWord.pronunciation}</span>}
                    {currentWord.romanization && (
                      <span dir="ltr" className="font-mono text-xs">
                        [{currentWord.romanization}]
                      </span>
                    )}
                  </p>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={playWordAudio}
                  aria-label="استمع إلى نطق الكلمة"
                >
                  <Volume2 />
                  {wordPlaying ? 'جارٍ التشغيل...' : 'استمع إلى النطق'}
                </Button>
              </CardContent>

              <CardContent className="flex flex-col items-center gap-3">
                {meaningVisible ? (
                  <>
                    <p className="text-2xl font-semibold">{currentWord.meaning}</p>
                    {currentWord.english && (
                      <p lang="en" dir="ltr" className="-mt-2 text-sm text-muted-foreground">
                        {currentWord.english}
                      </p>
                    )}
                    {currentWord.example && (
                      <div className="flex flex-col items-center gap-1 text-sm text-muted-foreground">
                        {/* The Korean example gives the hidden word away, so it waits for the reveal */}
                        {wordVisible && (
                          <p lang="ko" dir="ltr" className="text-base text-foreground/80">
                            {currentWord.example}
                          </p>
                        )}
                        {currentWord.example_ar ? (
                          <p>{currentWord.example_ar}</p>
                        ) : (
                          // No Arabic example yet: the English one stands in
                          currentWord.example_en && (
                            <p lang="en" dir="ltr">
                              {currentWord.example_en}
                            </p>
                          )
                        )}
                        {wordVisible && (
                          <Button variant="ghost" size="xs" onClick={playExampleAudio}>
                            <Volume2 />
                            استمع إلى المثال
                          </Button>
                        )}
                      </div>
                    )}
                    {hide !== 'none' && revealed && (
                      <Button
                        variant="ghost"
                        size="xs"
                        className="text-muted-foreground"
                        onClick={() => setRevealed(false)}
                      >
                        <EyeOff /> إخفاء مرة أخرى
                      </Button>
                    )}
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="h-16 w-full border-dashed text-muted-foreground"
                    onClick={() => setRevealed(true)}
                  >
                    المس لإظهار المعنى
                  </Button>
                )}
              </CardContent>
            </Card>

            {learning ? (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 text-base"
                  disabled={index === 0}
                  onClick={goPrev}
                >
                  <ArrowRight /> السابق
                </Button>
                <Button size="lg" className="h-14 text-base" onClick={goNext}>
                  التالي <ArrowLeft />
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 border-destructive/40 text-base text-destructive hover:text-destructive"
                  onClick={handleMarkUnknown}
                >
                  <ArrowRight /> لا أعرفها
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 border-success/40 text-base text-success hover:text-success"
                  onClick={handleMarkKnown}
                >
                  أعرفها <ArrowLeft />
                </Button>
              </div>
            )}

            <p className="hidden text-center text-xs text-muted-foreground md:block">
              {learning ? (
                <>
                  <kbd>→</kbd> السابق · <kbd>←</kbd> التالي · <kbd>Space</kbd> استماع
                  {hide !== 'none' && (
                    <>
                      {' '}
                      · <kbd>Enter</kbd> إظهار
                    </>
                  )}{' '}
                  · <kbd>H</kbd> تغيير الإخفاء
                </>
              ) : (
                <>
                  <kbd>→</kbd> لا أعرفها · <kbd>←</kbd> أعرفها · <kbd>Space</kbd> استماع
                  {hide !== 'none' && (
                    <>
                      {' '}
                      · <kbd>Enter</kbd> إظهار
                    </>
                  )}{' '}
                  · <kbd>H</kbd> تغيير الإخفاء
                </>
              )}
            </p>
            <p className="text-center text-xs text-muted-foreground md:hidden">
              {learning
                ? 'اسحب البطاقة يمينًا للكلمة التالية'
                : 'اسحب يسارًا: أعرفها · يمينًا: لا أعرفها'}
            </p>
          </>
        )
      )}
    </div>
  );
}
