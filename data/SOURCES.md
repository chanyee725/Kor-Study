# Sources

The 1222 entries (40 days, 31 words on days 1-22 and 30 on days 23-40) are the Korean side of the Eng-Study word list (`../Eng-Study/data/words`, columns word, meaning, example, example_ko). For each English headword:

- `korean` is Eng-Study's Korean meaning as is, so it can hold several senses ("지원자, 신청자") and repeat across days where two English words share one meaning.
- `example_ko` is Eng-Study's Korean example; `english` and `example_en` are its headword and English example.
- `romanization` (Revised Romanization), `pronunciation_ar` (Korean pronunciation in Arabic letters, an approximation), `meaning_ar` and `example_ar` were written for this app.

Romanization follows the pronunciation-based Revised Romanization (sound changes written, tensification not marked; National Institute of Korean Language, 2000: https://www.korean.go.kr/front_eng/roman/roman_01.do). `scripts/check_words.py` checks it with a rule-based romanizer, checks the structure and day sizes, and compares english / example_en with Eng-Study row by row when that checkout sits next to this one.
