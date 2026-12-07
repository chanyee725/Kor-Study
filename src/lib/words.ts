import { parseCsv } from "./csv";

export interface Word {
  korean: string;
  romanization: string;
  pronunciationAr: string;
  meaningAr: string;
  exampleKo: string;
  exampleAr: string;
  day: number;
}

// The CSV files in data/words are bundled at build time.
const files = import.meta.glob("/data/words/day*.csv", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function load(): Map<number, Word[]> {
  const days = new Map<number, Word[]>();
  for (const [path, text] of Object.entries(files)) {
    const m = /day(\d+)\.csv$/.exec(path);
    if (!m) continue;
    const day = Number(m[1]);
    const [, ...rows] = parseCsv(text);
    days.set(
      day,
      rows.map(([korean, romanization, pronunciationAr, meaningAr, exampleKo, exampleAr]) => ({
        korean,
        romanization,
        pronunciationAr,
        meaningAr,
        exampleKo,
        exampleAr,
        day,
      })),
    );
  }
  return days;
}

const byDay = load();

/** Day list comes from the bundled data files (no hard-coded count). */
export const dayNumbers = [...byDay.keys()].sort((a, b) => a - b);
export const TOTAL_DAYS = dayNumbers.length;

export function wordsOfDay(day: number): Word[] {
  return byDay.get(day) ?? [];
}

export function allWords(): Word[] {
  return dayNumbers.flatMap(wordsOfDay);
}

export function parseDay(raw: string | undefined): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && byDay.has(n) ? n : null;
}

export const dayKey = (day: number) => String(day).padStart(2, "0");
