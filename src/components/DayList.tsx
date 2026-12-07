import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { DayData } from '../types';

interface DayListProps {
  days: DayData[];
  studiedSet: Set<string>;
  wrongByDay: Record<string, string[]>;
  activeDay: number | null;
  isDayPlaying: boolean;
  onSelectDay: (day: number, mode: 'study' | 'quiz' | 'wrong-quiz') => void;
  onPlayDay: (day: number) => void;
  onStartWrongReview: (mode: 'study' | 'quiz') => void;
  onResetProgress: () => void;
}

export function DayList({
  days,
  studiedSet,
  wrongByDay,
  activeDay,
  isDayPlaying,
  onSelectDay,
  onPlayDay,
  onStartWrongReview,
  onResetProgress,
}: DayListProps) {
  const totalWords = days.reduce((sum, d) => sum + d.words.length, 0);
  const totalStudied = days.reduce(
    (sum, d) => sum + d.words.filter((w) => studiedSet.has(w.id)).length,
    0,
  );
  const wrongCount = Object.values(wrongByDay).reduce(
    (sum, ids) => sum + ids.length,
    0,
  );

  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-muted px-3 py-2">
              <p className="text-xs text-muted-foreground">كل ما تعلّمته</p>
              <p className="text-lg font-semibold tabular-nums">
                {totalStudied} / {totalWords}
              </p>
            </div>
            <div className="rounded-lg bg-muted px-3 py-2">
              <p className="text-xs text-muted-foreground">دفتر الأخطاء</p>
              <p className="text-lg font-semibold tabular-nums">{wrongCount} كلمة</p>
            </div>
          </div>
          {(wrongCount > 0 || totalStudied > 0) && (
            <div className="flex flex-wrap gap-2">
              {wrongCount > 0 && (
                <>
                  <Button size="sm" onClick={() => onStartWrongReview('study')}>
                    مراجعة الأخطاء
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onStartWrongReview('quiz')}
                  >
                    اختبار الأخطاء
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="ghost"
                className="ms-auto text-muted-foreground"
                onClick={() => setConfirmReset(true)}
              >
                مسح التقدّم
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {totalWords === 0 && (
        <Card>
          <CardContent className="text-sm">
            <p>
              <strong>لا توجد ملفات كلمات.</strong> أضف <code>data/words/day01.csv</code> ~{' '}
              <code>day40.csv</code> ثم أعد تحميل الصفحة.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {days.map((d) => {
          const count = d.words.length;
          const studied = d.words.filter((w) => studiedSet.has(w.id)).length;
          const wrongInDay = (wrongByDay[String(d.day)] ?? []).length;
          const pct = count > 0 ? Math.round((studied / count) * 100) : 0;
          const isPlaying = activeDay === d.day && isDayPlaying;

          return (
            <Card key={d.day} className={cn('gap-3 py-4', count === 0 && 'opacity-60')}>
              <CardContent className="flex flex-col gap-3 px-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">اليوم {d.day}</span>
                  <div className="flex items-center gap-1.5">
                    {wrongInDay > 0 && <Badge variant="destructive">أخطاء {wrongInDay}</Badge>}
                    {d.dayAudioUrl && (
                      <Button
                        size="sm"
                        variant={isPlaying ? 'default' : 'outline'}
                        className="h-7 gap-1 px-2 text-xs"
                        onClick={() => onPlayDay(d.day)}
                        aria-label={`${isPlaying ? 'إيقاف' : 'تشغيل'} صوت اليوم ${d.day}`}
                      >
                        {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
                        {isPlaying ? 'يعمل' : 'صوت'}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Progress value={pct} />
                  <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
                    <span>{count > 0 ? `${studied} / ${count} كلمة` : 'لا كلمات'}</span>
                    <span>{count > 0 ? `${pct}%` : '-'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button disabled={count === 0} onClick={() => onSelectDay(d.day, 'study')}>
                    دراسة
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={count === 0}
                    onClick={() => onSelectDay(d.day, 'quiz')}
                  >
                    اختبار
                  </Button>
                </div>
                {wrongInDay > 0 && (
                  <Button variant="outline" onClick={() => onSelectDay(d.day, 'wrong-quiz')}>
                    اختبار الأخطاء ({wrongInDay})
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>هل تريد مسح التقدّم؟</DialogTitle>
            <DialogDescription>سيُحذف تقدّم الدراسة ودفتر الأخطاء بالكامل.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmReset(false);
                onResetProgress();
              }}
            >
              مسح
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
