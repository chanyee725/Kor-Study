import { Link, useParams } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import { Progress } from "@/components/ui/progress";
import { ar } from "@/lib/ar";
import { useStore } from "@/lib/store";
import { parseDay, wordsOfDay } from "@/lib/words";

export default function DayPage() {
  const day = parseDay(useParams().n);
  const { status } = useStore();
  if (!day) return <NotFound />;
  const words = wordsOfDay(day);
  if (!words.length) return <p className="py-16 text-center text-muted-foreground">{ar.noData}</p>;
  const known = words.filter((w) => status[w.korean] === "known").length;
  const btn = "flex h-12 items-center justify-center rounded-xl text-base font-medium";
  return (
    <div>
      <h1 className="text-2xl font-bold">{ar.day(day)}</h1>
      <div className="mt-3 flex items-center gap-3">
        <Progress value={(known / words.length) * 100} className="h-1.5" />
        <span className="text-sm tabular-nums text-muted-foreground">{ar.progress(known, words.length)}</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link to={`/day/${day}/study?i=0`} className={`${btn} bg-primary text-primary-foreground`}>
          {ar.study}
        </Link>
        <Link to={`/day/${day}/quiz`} className={`${btn} border bg-card`}>
          {ar.quiz}
        </Link>
      </div>
      <ul className="mt-6 divide-y rounded-xl border bg-card">
        {words.map((w) => (
          <li key={w.korean} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <span lang="ko" className="text-lg font-medium">
                {w.korean}
              </span>
              <span dir="ltr" className="ms-2 text-sm text-muted-foreground">
                {w.romanization}
              </span>
            </div>
            <span className="text-end text-sm">{w.meaningAr}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
