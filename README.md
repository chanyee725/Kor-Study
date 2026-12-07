# Kor-Study

아랍어 사용자를 위한 40일 기초 한국어 단어 학습 웹앱 (개인용). 화면 문구는 아랍어, 레이아웃은 RTL 입니다.
화면과 동작은 Eng-Study 템플릿과 같습니다: 학습(이전/다음) → 한 바퀴 뒤 알아요/몰라요 체크, 퀴즈(객관식·쓰기), 오답 노트, 하단 Day 플레이어, PWA, 비밀번호 게이트.

## 데이터

- 단어: `data/words/day01.csv` ~ `day40.csv` (Day 당 20 단어, 출처는 `data/SOURCES.md`)
  - 컬럼: `korean,romanization,pronunciation_ar,meaning_ar,example_ko,example_ar`
  - 검사: `npm run check:words`
- 카드 앞면은 한국어 단어, 뜻은 아랍어, 예문은 한국어 + 아랍어 번역입니다.

## 음성 (edge-tts, `public/audio/` 는 git 제외)

```bash
uv run scripts/make-word-audio.py --day 1   # public/audio/day01/w01.mp3, w01-ex.mp3 ... (ko-KR-SunHiNeural)
uv run scripts/make-day-audio.py --day 1    # public/audio/day01.mp3: 한국어 단어 → 아랍어 뜻 → 한국어 예문
```

옵션 없이 실행하면 40일 전체를 만들고 이미 있는 파일은 건너뜁니다 (`--force` 로 다시 생성).
단어 음원 파일 이름은 Day CSV 안의 순번(`w01`~`w20`)입니다. 한글은 ascii slug 가 없어서 순번을 씁니다.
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
- 학습: `←` 다음 / `→` 이전
- 체크: `←` 알아요 / `→` 몰라요
