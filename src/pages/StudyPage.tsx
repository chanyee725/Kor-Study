import { Check, X } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import WordCard from "@/components/WordCard";
import { Progress } from "@/components/ui/progress";
import { ar } from "@/lib/ar";
import { mark } from "@/lib/store";
import { parseDay, wordsOfDay } from "@/lib/words";

export default function StudyPage() {
  const day = parseDay(useParams().n);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const words = day ? wordsOfDay(day) : [];
  const raw = Number(params.get("i"));
  const i = Number.isInteger(raw) && raw >= 0 ? Math.min(raw, words.length) : 0;
  const done = words.length > 0 && i >= words.length;

  const go = (next: number) => setParams({ i: String(next) }, { replace: true });

  useEffect(() => {
    if (params.get("i") !== String(i) && words.length) setParams({ i: String(i) }, { replace: true });
  }, [params, i, words.length, setParams]);

  const answer = (known: boolean) => {
    mark(words[i].korean, known ? "known" : "unknown");
    go(i + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || !words.length) return;
      if (e.key === "ArrowRight") answer(true);
      if (e.key === "ArrowLeft") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!day) return <NotFound />;
  if (!words.length) return <p className="py-16 text-center text-muted-foreground">{ar.noData}</p>;

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-xl font-bold">{ar.finished}</p>
        <Link to={`/day/${day}/quiz`} className="flex h-12 w-full items-center justify-center rounded-xl bg-primary font-medium text-primary-foreground">
          {ar.startQuiz}
        </Link>
        <button type="button" onClick={() => go(0)} className="text-sm text-muted-foreground underline">
          {ar.restart}
        </button>
        <button type="button" onClick={() => navigate(`/day/${day}`)} className="text-sm text-muted-foreground underline">
          {ar.words}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Progress value={(i / words.length) * 100} className="h-1.5" />
        <span className="text-sm tabular-nums text-muted-foreground">{ar.progress(i + 1, words.length)}</span>
      </div>
      <WordCard key={words[i].korean} word={words[i]} onSwipe={answer} />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => answer(false)} className="flex h-12 items-center justify-center gap-2 rounded-xl border bg-card text-destructive active:bg-muted">
          <X className="size-5" /> {ar.unknown}
        </button>
        <button type="button" onClick={() => answer(true)} className="flex h-12 items-center justify-center gap-2 rounded-xl border bg-card text-success active:bg-muted">
          <Check className="size-5" /> {ar.known}
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">{ar.swipeHint}</p>
    </div>
  );
}
