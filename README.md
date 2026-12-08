# Kor-Study

아랍어 사용자를 위한 40일 일상 회화 한국어 표현 학습 웹앱 (개인용). 화면 문구는 아랍어, 레이아웃은 RTL 입니다.
화면과 동작은 Eng-Study 템플릿과 같습니다: 학습(이전/다음) → 한 바퀴 뒤 알아요/몰라요 체크, 퀴즈(객관식·쓰기), 오답 노트, 하단 Day 플레이어, PWA, 비밀번호 게이트.

## 데이터

- 단어: `data/words/day01.csv` ~ `day40.csv` (일상 회화에서 자주 쓰는 표현 1200개, 하루 30개, Day 마다 주제가 있고 뒤로 갈수록 조금씩 어려워집니다. 너무 쉬운 기초 단어는 뺐습니다. 출처는 `data/SOURCES.md`)
  - 컬럼: `korean,romanization,pronunciation_ar,meaning_ar,example_ko,example_ar,english,example_en`
  - 검사: `npm run check:words` (구조, 40일 × 30개, Day 사이 중복 없음, 빈 칸 없음, 로마자 표기)
  - 로마자·아랍 문자 발음 채우기: `python3 scripts/fill_readings.py` (빈 칸만, `--force` 로 전체 다시)
- 카드 앞면은 한국어 표현, 뜻은 아랍어(+ 작은 영어 뜻), 예문은 한국어 + 아랍어 번역입니다.

## 음성 (edge-tts, `public/audio/` 에 커밋)

```bash
uv run scripts/make-word-audio.py --day 1   # public/audio/day01/w01.mp3, w01-ex.mp3 ... (ko-KR-SunHiNeural)
uv run scripts/make-day-audio.py --day 1    # public/audio/day01.mp3: 한국어 단어 → 아랍어 뜻 → 한국어 예문
```

옵션 없이 실행하면 40일 전체를 만들고 이미 있는 파일은 건너뜁니다 (`--force` 로 다시 생성).
단어 음원 파일 이름은 Day CSV 안의 순번(`w01`~`w30`)입니다. 한글은 ascii slug 가 없어서 순번을 씁니다.
`vite-plugin-study-data.ts` 의 `wordSlug()` 와 `scripts/make-word-audio.py` 의 `word_slug()` 를 같이 바꾸세요.
음원 파일이 없으면 브라우저 음성 합성(ko-KR)으로 대신 읽습니다.

## 실행 및 빌드

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

비밀번호는 빌드 환경 변수 `VITE_PASSCODE` 로 정합니다. 비워 두면 게이트 없이 열립니다.

## 단축키 (학습 화면, RTL)

- `Space`: 단어 발음 듣기
- `Enter`: 가려진 뜻(또는 단어) 보기 / 다시 가리기
- `H`: 가리기 전환 (لا شيء 없음 → المعنى 뜻 → الكلمة 단어)
- 학습: `←` 다음 / `→` 이전
- 체크: `←` 알아요 / `→` 몰라요

## 가리기 (암기 모드)

학습 화면 진행 바 아래의 **إخفاء** 탭에서 `لا شيء`(없음) / `المعنى`(뜻) / `الكلمة`(단어) 를 고르면 그쪽이 가려진 채로 카드가 나옵니다. 가려진 칸을 탭하거나 `Enter` 를 누르면 그 단어만 보이고, 다음 단어로 넘어가거나 모드를 바꾸면 다시 가려집니다. `الكلمة` 를 가리면 아랍어 발음 표기, 로마자, 한국어 예문도 함께 가려집니다. 선택은 브라우저에 저장되고, 예전 "뜻 가리기" 스위치를 켜 둔 저장값은 `المعنى` 로 이어집니다.
