import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import SpeakButton from "@/components/SpeakButton";
import { ar } from "@/lib/ar";
import { mark, useStore } from "@/lib/store";
import { allWords, parseDay, wordsOfDay, type Word } from "@/lib/words";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Q {
  word: Word;
  options: string[];
}

function build(words: Word[], pool: Word[]): Q[] {
  return shuffle(words).map((word) => {
    const others = shuffle(pool.filter((w) => w.meaningAr !== word.meaningAr)).slice(0, 3).map((w) => w.meaningAr);
    return { word, options: shuffle([word.meaningAr, ...others]) };
  });
}

export default function QuizPage() {
  const day = parseDay(useParams().n);
  if (!day) return <NotFound />;
  return <Quiz day={day} />;
}

function Quiz({ day }: { day: number }) {
  const { status } = useStore();
  // Decide the question set once on mount: wrong-answer words of the day, or the whole day when none.
  const [{ questions, wrongMode }] = useState(() => {
    const words = wordsOfDay(day);
    const wrong = words.filter((w) => status[w.korean] === "unknown");
    const pick = wrong.length ? wrong : words;
    const pool = words.length >= 4 ? words : allWords();
    return { questions: build(pick, pool), wrongMode: wrong.length > 0 };
  });
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const total = questions.length;
  const q = useMemo(() => questions[idx], [questions, idx]);

  if (!total) return <p className="py-16 text-center text-muted-foreground">{ar.noData}</p>;

  if (idx >= total) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-xl font-bold">{ar.score(score, total)}</p>
        <Link to={`/day/${day}/study?i=0`} className="text-sm text-muted-foreground underline">
          {ar.study}
        </Link>
        <Link to="/wrong" className="flex h-12 w-full items-center justify-center rounded-xl bg-primary font-medium text-primary-foreground">
          {ar.wrong}
        </Link>
        <button type="button" onClick={() => window.location.reload()} className="text-sm text-muted-foreground underline">
          {ar.restart}
        </button>
      </div>
    );
  }

  const pick = (opt: string) => {
    if (chosen !== null) return;
    setChosen(opt);
    const ok = opt === q.word.meaningAr;
    if (ok) setScore((s) => s + 1);
    mark(q.word.korean, ok ? "known" : "unknown");
  };

  return (
    <div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{wrongMode ? ar.quizModeWrong : ar.quizModeAll}</span>
        <span className="tabular-nums">{ar.quizOf(idx + 1, total)}</span>
      </div>
      <div className="mt-4 flex flex-col items-center rounded-xl border bg-card px-6 py-8 text-center">
        <SpeakButton text={q.word.korean} />
        <p lang="ko" className="mt-1 text-4xl font-bold text-primary break-keep">
          {q.word.korean}
        </p>
        <p dir="ltr" className="mt-2 text-muted-foreground">
          {q.word.romanization}
        </p>
      </div>
      <ul className="mt-4 flex flex-col gap-2.5">
        {q.options.map((opt) => {
          const isAnswer = opt === q.word.meaningAr;
          const state =
            chosen === null ? "" : isAnswer ? "border-success bg-success/10" : opt === chosen ? "border-destructive bg-destructive/10" : "opacity-60";
          return (
            <li key={opt}>
              <button
                type="button"
                onClick={() => pick(opt)}
                disabled={chosen !== null}
                className={`flex min-h-12 w-full items-center rounded-xl border bg-card px-4 py-3 text-start text-lg ${state}`}
              >
                {opt}
              </button>
            </li>
          );
        })}
      </ul>
      {chosen !== null && (
        <button
          type="button"
          onClick={() => {
            setChosen(null);
            setIdx((n) => n + 1);
          }}
          className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-primary font-medium text-primary-foreground"
        >
          {idx + 1 >= total ? ar.seeResult : ar.next}
        </button>
      )}
    </div>
  );
}
