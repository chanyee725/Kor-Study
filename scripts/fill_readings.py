#!/usr/bin/env python3
"""Fill the romanization and pronunciation_ar columns of data/words/dayNN.csv.

romanization: Revised Romanization from check_words.romanize, word by word (or its EXCEPTIONS entry).
pronunciation_ar: the pronounced syllables (after the same sound changes) written in Arabic letters,
an approximation for Arabic readers (no p, e/eo/eu distinctions in Arabic script).

Usage: python3 scripts/fill_readings.py [--days 1-40] [--force]
Without --force only empty cells are filled.
"""
import csv
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_words import COLUMNS, EXCEPTIONS, EXPECTED_DAYS, WORDS, parse_days, pronounce, romanize_token  # noqa: E402

# Hangul spelling of the pronunciation for the EXCEPTIONS words ("|" blocks a sound change inside a word).
SPOKEN = {
    "큰일 나다": "큰닐 나다",
    "웬일이야": "웬니리야",
    "별일 없다": "별릴 업다",
    "식후": "시쿠",
    "다운로드하다": "다운|로드하다",
    "원룸": "원|룸",
    "신혼여행": "신혼녀행",
    "급행": "그팽",
    "긁히다": "글키다",
    "눈에 밟히다": "누네 발피다",
    "맑게 개다": "말게 개다",
    "업로드하다": "업|로드하다",
}

INIT_AR = {"ㄱ": "ك", "ㄲ": "ك", "ㄴ": "ن", "ㄷ": "د", "ㄸ": "ت", "ㄹ": "ر", "ㅁ": "م", "ㅂ": "ب", "ㅃ": "ب",
           "ㅅ": "س", "ㅆ": "س", "ㅇ": "", "ㅈ": "ج", "ㅉ": "ج", "ㅊ": "تش", "ㅋ": "ك", "ㅌ": "ت", "ㅍ": "ب", "ㅎ": "ه"}
VOW_AR = {"ㅏ": "ا", "ㅐ": "ي", "ㅑ": "يا", "ㅒ": "يي", "ㅓ": "و", "ㅔ": "ي", "ㅕ": "يو", "ㅖ": "يي", "ㅗ": "و",
          "ㅘ": "وا", "ㅙ": "وي", "ㅚ": "وي", "ㅛ": "يو", "ㅜ": "و", "ㅝ": "وو", "ㅞ": "وي", "ㅟ": "وي", "ㅠ": "يو",
          "ㅡ": "و", "ㅢ": "وي", "ㅣ": "ي"}
# a vowel that starts a word needs a hamza seat
WORD_START = {"ㅏ": "آ", "ㅓ": "أو", "ㅗ": "أو", "ㅜ": "أو", "ㅡ": "أو", "ㅣ": "إي", "ㅐ": "إي", "ㅔ": "إي"}
FIN_AR = {"ㄱ": "ك", "ㄴ": "ن", "ㄷ": "ت", "ㄹ": "ل", "ㅁ": "م", "ㅂ": "ب", "ㅇ": "نغ", "": ""}
NEUTRAL_FIN = {"ㄲ": "ㄱ", "ㅋ": "ㄱ", "ㅅ": "ㄷ", "ㅆ": "ㄷ", "ㅈ": "ㄷ", "ㅊ": "ㄷ", "ㅌ": "ㄷ", "ㅍ": "ㅂ", "ㅎ": "",
               "ㄳ": "ㄱ", "ㄵ": "ㄴ", "ㄶ": "ㄴ", "ㄺ": "ㄱ", "ㄻ": "ㅁ", "ㄼ": "ㄹ", "ㄽ": "ㄹ", "ㄾ": "ㄹ", "ㄿ": "ㅂ",
               "ㅀ": "ㄹ", "ㅄ": "ㅂ"}


def arabic_token(token):
    syl = pronounce(token)
    if syl is None:
        return token
    out, prev_fin = "", ""
    for i, (ini, vow, fin) in enumerate(syl):
        if ini == "ㅇ":
            out += WORD_START.get(vow, VOW_AR[vow]) if i == 0 else VOW_AR[vow]
        else:
            out += ("ل" if ini == "ㄹ" and prev_fin == "ㄹ" else INIT_AR[ini]) + VOW_AR[vow]
        fin = NEUTRAL_FIN.get(fin, fin)
        out += FIN_AR[fin]
        prev_fin = fin
    return out


def readings(korean):
    rom = EXCEPTIONS.get(korean) or " ".join(romanize_token(t) for t in re.findall(r"[가-힣]+", korean))
    spoken = SPOKEN.get(korean, korean)
    ar = " ".join("".join(arabic_token(p) for p in w.split("|")) for w in re.findall(r"[가-힣|]+", spoken))
    return rom, ar


def main():
    args = sys.argv[1:]
    days = parse_days(args[args.index("--days") + 1]) if "--days" in args else range(1, EXPECTED_DAYS + 1)
    force = "--force" in args
    for d in days:
        f = WORDS / f"day{d:02d}.csv"
        with f.open(encoding="utf-8", newline="") as fh:
            rows = list(csv.DictReader(fh))
        for r in rows:
            rom, ar = readings(r["korean"].strip())
            if force or not r["romanization"].strip():
                r["romanization"] = rom
            if force or not r["pronunciation_ar"].strip():
                r["pronunciation_ar"] = ar
        with f.open("w", encoding="utf-8", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=COLUMNS, lineterminator="\n")
            w.writeheader()
            w.writerows(rows)
        print(f"{f.name}: {len(rows)} rows")


if __name__ == "__main__":
    main()
