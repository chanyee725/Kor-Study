#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["edge-tts>=6.1.9"]
# ///
"""Generate pronunciation MP3s per word and per example (Korean voice) with edge-tts.

Writes public/audio/dayNN/wNN.mp3 (word) and wNN-ex.mp3 (example sentence), where NN is the
word's 1-based position in data/words/dayNN.csv. Hangul has no ascii slug, so files are keyed
by position. vite-plugin-study-data.ts maps each word to its files with the same rule.

Usage:
    uv run scripts/make-word-audio.py            # every day, skip existing
    uv run scripts/make-word-audio.py --day 1
    uv run scripts/make-word-audio.py --force
"""

from __future__ import annotations

import argparse
import asyncio
import csv
from pathlib import Path

import edge_tts

KO_VOICE = "ko-KR-SunHiNeural"
ROOT = Path(__file__).resolve().parent.parent
WORDS_DIR = ROOT / "data" / "words"
OUT_DIR = ROOT / "public" / "audio"


def word_slug(idx: int) -> str:
    """File base name for the idx-th (0-based) word. Keep in sync with wordSlug() in
    vite-plugin-study-data.ts."""
    return f"w{idx + 1:02d}"


def read_words(csv_path: Path) -> list[tuple[str, str]]:
    """(korean word, korean example) for every row with a word, in file order."""
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        return [
            (w, (row.get("example_ko") or "").strip())
            for row in csv.DictReader(f)
            if (w := (row.get("korean") or "").strip())
        ]


async def synth(sem: asyncio.Semaphore, text: str, out_path: Path) -> bool:
    async with sem:
        tmp = out_path.with_suffix(".part")
        for attempt in range(3):
            try:
                await edge_tts.Communicate(text, KO_VOICE).save(str(tmp))
                if tmp.exists() and tmp.stat().st_size > 0:
                    tmp.replace(out_path)
                    return True
            except Exception:
                if attempt == 2:
                    tmp.unlink(missing_ok=True)
                    print(f"  failed: {text}")
                    return False
                await asyncio.sleep(0.5 * (attempt + 1))
        return False


async def make_day(day: int, force: bool, sem: asyncio.Semaphore) -> tuple[int, int]:
    csv_path = WORDS_DIR / f"day{day:02d}.csv"
    if not csv_path.exists():
        return 0, 0
    out_dir = OUT_DIR / f"day{day:02d}"
    out_dir.mkdir(parents=True, exist_ok=True)
    jobs = []
    for idx, (word, example) in enumerate(read_words(csv_path)):
        slug = word_slug(idx)
        for text, out_path in ((word, out_dir / f"{slug}.mp3"), (example, out_dir / f"{slug}-ex.mp3")):
            if text and (force or not out_path.exists()):
                jobs.append(synth(sem, text, out_path))
    results = await asyncio.gather(*jobs)
    return sum(results), len(results) - sum(results)


async def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--day", type=int, help="Only this day (1-40)")
    parser.add_argument("--force", action="store_true", help="Regenerate existing files")
    parser.add_argument("--concurrency", type=int, default=6)
    args = parser.parse_args()
    sem = asyncio.Semaphore(args.concurrency)
    days = [args.day] if args.day else range(1, 41)
    for day in days:
        made, failed = await make_day(day, args.force, sem)
        print(f"day{day:02d}: {made} written, {failed} failed")


if __name__ == "__main__":
    asyncio.run(main())
