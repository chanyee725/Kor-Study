#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["edge-tts>=6.1.9"]
# ///
"""Build public/audio/dayNN.mp3 for the day-audio player.

Per word: Korean word x2, Arabic meaning, Korean example (short pauses between).
Voices: ko-KR-SunHiNeural (Korean), ar-SA-ZariyahNeural (Arabic).

Usage: uv run scripts/make-day-audio.py 1 [2 3 ...]   (or --all)
Needs ffmpeg on PATH (used to generate the silence between clips).
"""
import asyncio
import csv
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
KO, AR = "ko-KR-SunHiNeural", "ar-SA-ZariyahNeural"


async def tts(text: str, voice: str) -> bytes:
    out = bytearray()
    async for chunk in edge_tts.Communicate(text, voice).stream():
        if chunk["type"] == "audio":
            out += chunk["data"]
    if not out:
        raise RuntimeError(f"no audio for {text!r}")
    return bytes(out)


def silence(seconds: float, path: Path) -> bytes:
    # same codec params as edge-tts output (24 kHz mono mp3) so clips concatenate cleanly
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
         "-t", str(seconds), "-codec:a", "libmp3lame", "-b:a", "48k", str(path)],
        check=True,
    )
    return path.read_bytes()


async def build_day(day: int) -> Path:
    src = ROOT / "data" / "words" / f"day{day:02d}.csv"
    rows = list(csv.DictReader(src.open(encoding="utf-8", newline="")))
    dst = ROOT / "public" / "audio" / f"day{day:02d}.mp3"
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        short = silence(0.6, Path(tmp) / "s.mp3")
        long = silence(1.2, Path(tmp) / "l.mp3")
        buf = bytearray()
        for r in rows:
            ko, meaning, ex = r["korean"], r["meaning_ar"], r["example_ko"]
            w = await tts(ko, KO)
            m = await tts(meaning, AR)
            e = await tts(ex, KO)
            buf += w + short + w + short + m + short + e + long
            print(f"  {ko}")
    dst.write_bytes(bytes(buf))
    print(f"wrote {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KiB)")
    return dst


def main() -> None:
    args = sys.argv[1:]
    days = list(range(1, 41)) if args == ["--all"] else [int(a) for a in args]
    if not days:
        sys.exit(__doc__)
    for d in days:
        print(f"day {d}")
        asyncio.run(build_day(d))


if __name__ == "__main__":
    main()
