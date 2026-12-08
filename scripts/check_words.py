#!/usr/bin/env python3
"""Validate data/words/dayNN.csv: structure, duplicates and Revised Romanization.

The vocabulary is the Korean side of the Eng-Study word list (40 days, 1222
entries, 30-31 per day). The `korean` column is that list's Korean meaning as
is, so it can hold several senses and repeat across days (two English words can
share one Korean meaning). A row is identified by (day, english) instead.
example_ar may still be empty (a warning, not an error); english / example_en are
compared with ../Eng-Study/data/words when that checkout exists.

Usage: python3 scripts/check_words.py [--days 1-10] [--quiet]
The romanizer implements the main pronunciation-based RR rules (liaison,
final-consonant neutralisation, nasalisation, lateralisation, aspiration,
palatalisation). Tensification is not written in RR, so it is ignored.
Mismatches are reported for manual review (compound-word edge cases exist).
"""
import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORDS = ROOT / "data" / "words"
EXPECTED_DAYS = 40
EXPECTED_WORDS = 1222
# Eng-Study's split: 1222 words over 40 days, the first 22 days get 31 and the rest 30.
EXPECTED_PER_DAY = {d: 31 if d <= 22 else 30 for d in range(1, EXPECTED_DAYS + 1)}
# The source list (read only). When this checkout sits next to Eng-Study, every day's
# english / example_en must match it row for row; otherwise only the counts are checked.
SOURCE = ROOT.parent / "Eng-Study" / "data" / "words"
COLUMNS = ["korean", "romanization", "pronunciation_ar", "meaning_ar", "example_ko", "example_ar", "english", "example_en"]
REQUIRED = [c for c in COLUMNS if c != "example_ar"]  # Arabic example sentences are not written yet

L_LIST = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"
V_LIST = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"
T_LIST = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ",
          "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"]
# (stays as batchim, moves to next syllable on liaison)
SPLIT = {"ㄳ": ("ㄱ", "ㅅ"), "ㄵ": ("ㄴ", "ㅈ"), "ㄶ": ("ㄴ", "ㅎ"), "ㄺ": ("ㄹ", "ㄱ"), "ㄻ": ("ㄹ", "ㅁ"),
         "ㄼ": ("ㄹ", "ㅂ"), "ㄽ": ("ㄹ", "ㅅ"), "ㄾ": ("ㄹ", "ㅌ"), "ㄿ": ("ㄹ", "ㅍ"), "ㅀ": ("ㄹ", "ㅎ"),
         "ㅄ": ("ㅂ", "ㅅ")}
NEUTRAL = {"ㄱ": "ㄱ", "ㄲ": "ㄱ", "ㅋ": "ㄱ", "ㄷ": "ㄷ", "ㅅ": "ㄷ", "ㅆ": "ㄷ", "ㅈ": "ㄷ", "ㅊ": "ㄷ",
           "ㅌ": "ㄷ", "ㅂ": "ㅂ", "ㅍ": "ㅂ", "ㄴ": "ㄴ", "ㄹ": "ㄹ", "ㅁ": "ㅁ", "ㅇ": "ㅇ"}
INIT = dict(zip(L_LIST, ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"]))
VOW = dict(zip(V_LIST, ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"]))
FIN = {"ㄱ": "k", "ㄴ": "n", "ㄷ": "t", "ㄹ": "l", "ㅁ": "m", "ㅂ": "p", "ㅇ": "ng", "": ""}
ASPIRATE = {"ㄱ": "ㅋ", "ㄷ": "ㅌ", "ㅈ": "ㅊ", "ㅂ": "ㅍ"}


def decompose(token):
    out = []
    for ch in token:
        c = ord(ch) - 0xAC00
        if 0 <= c < 11172:
            out.append([L_LIST[c // 588], V_LIST[(c % 588) // 28], T_LIST[c % 28]])
        else:
            out.append(None)
    return out


def pronounce(token):
    """Apply the sound changes to one Hangul run; returns [initial, vowel, final] jamo per syllable."""
    syl = decompose(token)
    if any(s is None for s in syl):
        return None
    n = len(syl)
    for i in range(n - 1):
        cur, nxt = syl[i], syl[i + 1]
        t = cur[2]
        if not t:
            continue
        # ㅎ-batchim + ㄱㄷㅈ -> aspirate; ㄶ/ㅀ likewise
        if t in ("ㅎ", "ㄶ", "ㅀ") and nxt[0] in ("ㄱ", "ㄷ", "ㅈ"):
            nxt[0] = ASPIRATE[nxt[0]]
            cur[2] = {"ㅎ": "", "ㄶ": "ㄴ", "ㅀ": "ㄹ"}[t]
            continue
        if nxt[0] == "ㅇ":
            if nxt[1] == "ㅣ" and t in ("ㄷ", "ㅌ") :
                nxt[0] = "ㅈ" if t == "ㄷ" else "ㅊ"
                cur[2] = ""
            elif t == "ㅇ":
                pass
            elif t == "ㅎ":
                cur[2] = ""
            elif t in SPLIT:
                stay, move = SPLIT[t]
                if move == "ㅎ":
                    cur[2] = ""
                    nxt[0] = stay
                else:
                    cur[2] = stay
                    nxt[0] = move
            else:
                cur[2] = ""
                nxt[0] = {"ㄲ": "ㄲ", "ㅋ": "ㅋ"}.get(t, t)
            continue
        # consonant follows: neutralise (keep ㅎ info for aspiration of next)
        if t == "ㅎ" and nxt[0] == "ㅅ":
            cur[2] = ""
            continue
        if nxt[0] == "ㅎ" and t not in ("ㅎ",):
            rep = NEUTRAL.get(SPLIT.get(t, (t,))[0] if t in ("ㄳ", "ㄺ", "ㅄ") else t, None)
            if t in SPLIT:
                rep = NEUTRAL[SPLIT[t][0]]
            if rep in ASPIRATE:
                cur[2] = ""
                nxt[0] = ASPIRATE[rep]
                continue
        if t in SPLIT:
            # ㄺ -> ㄱ before ㄱ is skipped; default: ㄺ->ㄱ, ㄻ->ㅁ, ㄼ->ㄹ (넓), ㄿ->ㅂ, others first
            rep = {"ㄺ": "ㄱ", "ㄻ": "ㅁ", "ㄿ": "ㅂ"}.get(t, SPLIT[t][0])
            cur[2] = rep
        elif t == "ㅎ":
            cur[2] = ""
        else:
            cur[2] = NEUTRAL[t]
        t = cur[2]
        nl = nxt[0]
        if nl in ("ㄴ", "ㅁ") and t in ("ㄱ", "ㄷ", "ㅂ"):
            cur[2] = {"ㄱ": "ㅇ", "ㄷ": "ㄴ", "ㅂ": "ㅁ"}[t]
        elif nl == "ㄹ":
            if t in ("ㄱ", "ㅂ", "ㅁ", "ㅇ"):
                nxt[0] = "ㄴ"
                if t == "ㄱ":
                    cur[2] = "ㅇ"
                if t == "ㅂ":
                    cur[2] = "ㅁ"
            elif t == "ㄴ":
                cur[2] = "ㄹ"
        elif nl == "ㄴ" and t == "ㄹ":
            nxt[0] = "ㄹ"
    return syl


def romanize_token(token):
    syl = pronounce(token)
    if syl is None:
        return None
    res = ""
    prev_l_final = False
    for i, (l, v, t) in enumerate(syl):
        ini = INIT.get(l, "")
        if l == "ㄹ" and prev_l_final:
            ini = "l"
        if t in SPLIT:
            t = {"ㄺ": "ㄱ", "ㄻ": "ㅁ", "ㄿ": "ㅂ"}.get(t, SPLIT[t][0])
        res += ini + VOW[v] + FIN.get(NEUTRAL.get(t, "") if t else "", "")
        prev_l_final = t == "ㄹ"
    return res


def romanize(text):
    """Romanize every Hangul run separately (punctuation and Latin text split words)."""
    return "".join(romanize_token(p) for p in re.findall(r"[가-힣]+", text))


# Compound-word sound changes (n-insertion etc.) the generic rules do not model.
EXCEPTIONS: dict[str, str] = {}


def norm(s):
    return re.sub(r"[^a-z]", "", s.lower())


def parse_days(spec):
    if not spec:
        return range(1, EXPECTED_DAYS + 1)
    a, _, b = spec.partition("-")
    return range(int(a), int(b or a) + 1)


def load_source(day):
    f = SOURCE / f"day{day:02d}.csv"
    if not f.exists():
        return None
    with f.open(encoding="utf-8", newline="") as fh:
        return [(r["word"].strip(), (r.get("example") or "").strip()) for r in csv.DictReader(fh)]


def main():
    args = sys.argv[1:]
    days = parse_days(args[args.index("--days") + 1]) if "--days" in args else range(1, EXPECTED_DAYS + 1)
    quiet = "--quiet" in args
    ids, problems, mism, total = set(), [], 0, 0
    no_example_ar, source_days = 0, 0
    for d in days:
        f = WORDS / f"day{d:02d}.csv"
        if not f.exists():
            problems.append(f"{f.name}: missing")
            continue
        with f.open(encoding="utf-8", newline="") as fh:
            rd = csv.DictReader(fh)
            if rd.fieldnames != COLUMNS:
                problems.append(f"{f.name}: bad header {rd.fieldnames}")
                continue
            rows = list(rd)
        if len(rows) != EXPECTED_PER_DAY.get(d, -1):
            problems.append(f"{f.name}: {len(rows)} rows (need {EXPECTED_PER_DAY.get(d)})")
        total += len(rows)
        src = load_source(d)
        if src is not None:
            source_days += 1
            mine = [((r["english"] or "").strip(), (r["example_en"] or "").strip()) for r in rows]
            if [w for w, _ in mine] != [w for w, _ in src]:
                problems.append(f"{f.name}: english words differ from Eng-Study {SOURCE.name}/{f.name}")
            else:
                for ln, ((_, a), (w, b)) in enumerate(zip(mine, src), start=2):
                    if a != b:
                        problems.append(f"{f.name}:{ln}: example_en of '{w}' differs from Eng-Study")
        for ln, r in enumerate(rows, start=2):
            for c in REQUIRED:
                if not (r.get(c) or "").strip():
                    problems.append(f"{f.name}:{ln}: empty {c}")
            k = (r["korean"] or "").strip()
            rid = (d, (r["english"] or "").strip())
            if rid in ids:
                problems.append(f"{f.name}:{ln}: duplicate english '{rid[1]}' in the same day")
            ids.add(rid)
            for c in ("pronunciation_ar", "meaning_ar"):
                if not re.search(r"[؀-ۿ]", r[c] or ""):
                    problems.append(f"{f.name}:{ln}: {c} has no Arabic letters")
            if not (r["example_ar"] or "").strip():
                no_example_ar += 1
            elif not re.search(r"[؀-ۿ]", r["example_ar"]):
                problems.append(f"{f.name}:{ln}: example_ar has no Arabic letters")
            if not re.search(r"[가-힣]", k):
                problems.append(f"{f.name}:{ln}: korean has no Hangul")
            if not re.search(r"[가-힣]", r["example_ko"] or ""):
                problems.append(f"{f.name}:{ln}: example_ko has no Hangul")
            exp = EXCEPTIONS.get(k) or romanize(k)
            if exp is not None and norm(exp) != norm(r["romanization"]):
                mism += 1
                problems.append(f"{f.name}:{ln}: {k} romanization '{r['romanization']}' != expected '{exp}'")
    if days == range(1, EXPECTED_DAYS + 1):
        extra = sorted(set(WORDS.glob("day*.csv")) - {WORDS / f"day{d:02d}.csv" for d in days})
        problems += [f"{x.name}: unexpected extra day file" for x in extra]
        if total != EXPECTED_WORDS:
            problems.append(f"expected {EXPECTED_WORDS} words, found {total}")
    if not quiet or problems:
        for p in problems:
            print(p)
    if no_example_ar:
        # Not an error yet: the Arabic example sentences are still being written, and the app hides the empty line.
        print(f"warning: {no_example_ar} row(s) have an empty example_ar")
    if not source_days:
        print(f"warning: Eng-Study source not found at {SOURCE}, english/example_en not compared")
    print(
        f"checked {len(list(days))} day(s), {total} words, {len(problems)} issue(s) ({mism} romanization), "
        f"{source_days} day(s) compared with Eng-Study"
    )
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
