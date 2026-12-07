import { Link } from "react-router-dom";
import { ar } from "@/lib/ar";
import { useStore } from "@/lib/store";
import { dayNumbers, wordsOfDay } from "@/lib/words";

export default function WrongPage() {
  const { status } = useStore();
  const groups = dayNumbers
    .map((n) => ({ n, words: wordsOfDay(n).filter((w) => status[w.korean] === "unknown") }))
    .filter((g) => g.words.length);
  return (
    <div>
      <h1 className="text-2xl font-bold">{ar.wrongTitle}</h1>
      {!groups.length && <p className="mt-10 text-center text-muted-foreground">{ar.noWrong}</p>}
      {groups.map(({ n, words }) => (
        <section key={n} className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-medium">
              {ar.day(n)} <span className="text-sm tabular-nums text-muted-foreground">({words.length})</span>
            </h2>
            <Link to={`/day/${n}/quiz`} className="rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground">
              {ar.reviewDay}
            </Link>
          </div>
          <ul className="divide-y rounded-xl border bg-card">
            {words.map((w) => (
              <li key={w.korean} className="flex items-center justify-between gap-3 px-4 py-3">
                <span>
                  <span lang="ko" className="text-lg font-medium">
                    {w.korean}
                  </span>
                  <span dir="ltr" className="ms-2 text-sm text-muted-foreground">
                    {w.romanization}
                  </span>
                </span>
                <span className="text-end text-sm">{w.meaningAr}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
