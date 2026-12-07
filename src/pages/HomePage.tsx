import { Link } from "react-router-dom";
import { ar } from "@/lib/ar";
import { useStore } from "@/lib/store";
import { dayNumbers, wordsOfDay } from "@/lib/words";

export default function HomePage() {
  const { status } = useStore();
  const wrongCount = Object.values(status).filter((s) => s === "unknown").length;
  return (
    <div>
      <p className="py-2 text-sm text-muted-foreground">{ar.tagline}</p>
      <Link to="/wrong" className="mb-4 flex items-center justify-between rounded-xl bg-muted px-4 py-3 text-sm">
        <span>{ar.wrong}</span>
        <span className="tabular-nums text-muted-foreground">{wrongCount}</span>
      </Link>
      <ul className="grid grid-cols-4 gap-2.5">
        {dayNumbers.map((n) => {
          const words = wordsOfDay(n);
          const known = words.filter((w) => status[w.korean] === "known").length;
          const done = words.length > 0 && known === words.length;
          return (
            <li key={n}>
              <Link
                to={`/day/${n}`}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl border bg-card text-center active:bg-muted ${done ? "border-primary/40" : ""}`}
              >
                <span className="text-xl font-bold tabular-nums">{n}</span>
                <span className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                  {known}/{words.length || 20}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
