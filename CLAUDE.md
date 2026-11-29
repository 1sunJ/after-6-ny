# AFTER 6 — game day!!

> **v2 (2026-11-29~): `v2/` 폴더에 새로 만든 PC용 1분 미니게임 릴레이가 있다. 자세한 내용은 `v2/README.md`를 볼 것.**
> - v2는 DOM + CSS + 바닐라 JS(1920×1080 고정 스테이지)이고, 화면 문구는 **한국어 + 영어**다(일본어 쓰지 않음). 문구·난이도는 전부 `v2/js/config.js`에 있다.
> - 톤 원칙: "상황은 허접하게, 만듦새는 진지하게". 실사 컷아웃만 일부러 뻣뻣한 종이인형처럼 움직이고(`core.js`의 `hop`), 타이포·전환·여백은 브랜드 가이드대로 깔끔하게 유지한다.
> - PT 시연용이라 실패해도 다음 업무로 넘어가야 한다. 이 동작을 깨지 말 것.
> - `_raw/`(Figma 원본)는 git에 올리지 않는다.
> - 아래 내용은 루트의 v1(모바일 세로, 일본어)에 대한 것이다.

사회인 야구팀 **AFTER 6**(퇴근 후 야구를 '진지한 업무'로 대하는 직장인 팀) 브랜딩용 원버튼 타격 웹 게임.
슬로건: `野球は、本気の仕事だ。` / `BASEBALL IS SERIOUS BUSINESS.` / `18時以降に会いましょう。`

- 저장소: https://github.com/YANGNYOUNG/baseball-game (배포: GitHub Pages, `main` / root)
- 빌드 도구 없음. 순수 HTML + Canvas 2D + 바닐라 JS (클래식 `<script>`, 전역 공유). 이 머신에는 node가 없음.

## 게임 기획 (확정)

- **하루 근무 = 한 경기.** 09:00 시작, 공 하나당 30분, 18구 후 18:00 종료.
- **조작:** 공이 링(決裁 존)에 겹치는 순간 탭 / 스페이스. 필살기는 `必殺` 버튼 / S 키.
- **판정:** PERFECT = 홈런, GOOD = 안타, FOUL, MISS(헛스윙) / STRIKE(그냥 보냄). 미스마다 커피(목숨) -1.
- **이벤트:** 12:00 점심(커피 +1). 18:00에 목표 실적(4,000) 미달이면 연장전(야근) 3구. 커피 0이면 번아웃(조퇴).
- **엔딩 4종:** `kaltoe`(정시 퇴근) / `overtime_clear` / `overtime_fail` / `burnout`.
- **구종 = 업무:** 通常業務, 差し戻しスライダー, 金曜夕方の爆弾(느리다가 급가속), 「ちょっといい?」(공중에서 멈춤). 17:30 마지막 공은 항상 「ちょっといい?」.
- **스탯(1~5):** 야근 내성 → 커피 개수 / 눈치 → 판정 범위 / 회식력 → 점수 배율 / 아부력 → 필살 게이지 충전.
- **MVP 캐릭터:** 부장(部長) · 차장(次長) · 신입(新人). 투수는 계장(係長) 뒷모습. 사용자가 "차장"으로 확정함. 과장으로 바꾸지 말 것.
- **밸런스는 사용자가 신경 쓰지 않음.** 수치는 `BALANCE`에 모여 있음.

## 디자인 규칙 (중요)

첫 버전(굵은 외곽선, 만화 집중선, 관중석, 한국어 위주의 B급 연출)은 사용자가 "조잡하다"며 반려했음. 지금 톤을 유지할 것:

- **레퍼런스:** Figma 스토리보드 프레임 27 · 28 · 25 · 26의 사진들. 깔끔한 화이트/블루그레이 스튜디오, 오피스 소품 탑뷰, 블루 눈금 벽시계, 네온 그린 띠.
- **기본은 흰 배경.** 색과 사진은 포인트로만 쓴다. 블루 `#0065F7` 타이포, 네온 그린 `#5CFF68` 하이라이트 박스(`highlight()`)와 띠, 오렌지 `#FF915A`는 작은 악센트, 도장만 레드.
- **화면 문구는 일본어 + 영어.** 한국어는 쓰지 않음(코드 주석, README는 한국어 OK). 유머는 비주얼이 아니라 카피로.
- **폰트:** Outfit(영문·숫자) + Noto Sans JP(일본어). 브랜드 폰트 Altotype은 웹에서 무료로 쓸 수 없어서 Outfit으로 대체.
- **글자 크기:** 720×1280 논리 캔버스 기준 최소 약 20px. 본문 26~30px, 헤드라인 56px 이상. "글씨가 작다"는 피드백이 있었음.
- **결과 연출:** 스토리보드 사진을 전체 화면 슬라이드(위 영문 헤드라인, 가운데 16:9 사진, 아래 그린 박스 일본어)로 짧게 보여주는 방식. `drawSlide()`.

## 파일 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 진입점. Google Fonts 로드, 스크립트 `?v=N` 캐시 버스팅 |
| `js/config.js` | **기획 데이터 전부**: `BRAND`, `FONT`, `CHARACTERS`(대사·필살기), `PITCHES`, `JUDGE`, `BALANCE`, `COMMENTARY`, `SLIDES`, `ENDINGS`, `INSERTS`, `pickTitle()` |
| `js/scenes.js` | `LoadingScene` → `TitleScene` → `SelectScene` → `GameScene` → `ResultScene`, `drawSlide()` |
| `js/fx.js` | 그리기 도우미(`text`, `highlight`, `button`, `drawClock`, `drawCup`, `drawBall`, `stamp`, `studio`)와 `FX` 이펙트 매니저 |
| `js/assets.js` | 이미지 로딩. 투명 여백 자동 트림, 흰 배경 키잉(투수), `drawPose()`(발끝 기준), `drawCover()` |
| `js/audio.js` | 임시 BGM과 효과음. Web Audio로 직접 합성(외부 음원 없음) |
| `js/main.js` | 캔버스 스케일링, 루프, 입력, `Clock`, 디버그 URL 파라미터 |
| `assets/chars/{bujang,chajang,sinip}/` | 포즈 PNG: `idle swing miss special win lose` (투명 배경) |
| `assets/pitcher/gyejang_back.png` | 캐릭터 시트에서 잘라낸 계장 뒷모습 (흰 배경, 런타임에 키잉) |
| `assets/scenes/*.jpg` | 스토리보드 컷 (아래 매핑) |

## Figma

- 파일 키 `fp66jkRezX9ylidOwjVSld` (claude.ai Figma 커넥터로 연결됨).
- `인물별` 섹션(4:2): 부장, 차장, 신입 포즈. `캐릭터 시트`(1:33): 9명의 앞·옆·뒤와 표정. `설명`(1:149): 브랜드 컬러와 폰트. 포스터(1:240).
- 스토리보드 프레임: 27 = 1:54, 28 = 1:77, 25 = 1:103, 26 = 1:126.
- **주의:** `download_assets`의 `export` 렌더에는 흰 배경이 깔림. 투명 컷아웃은 `rawImages` 중 큰 이미지를 쓸 것.
- **스토리보드 매핑** (`assets/scenes/`):
  - keyvisual = 01, desk = 02, serious = 04, papers = 08, ball = 09, clockout = 11
  - meeting = 10, empty = 12, elevator = 13, grip = 16, strike = 18
  - impact = 19, swing = 21, clock = 23, diamond = 24
  - `clockout`, `keyvisual`, `serious`에는 원본 문구가 이미지에 박혀 있음. 텍스트를 올릴 땐 주의할 것. 성적표 헤더는 문구 없는 `reportImg`를 씀.

## 실행 · 테스트

```bash
python3 -m http.server 8765 --bind 127.0.0.1   # 파일 더블클릭(file://)은 getImageData가 막혀서 안 됨
```

디버그 URL 파라미터 (`js/main.js`):

- `?scene=select|game|result`
- `&char=bujang|chajang|sinip`
- `&auto=1` 자동 플레이, `&auto=2` 항상 퍼펙트
- `&ff=초` 게임 시간 빨리감기 (`Clock.offset`으로 `performance.now` 보정)
- `&gauge=100`, `&quota=N`, `&ending=burnout` 등 (result 화면용)

**화면 확인:** 헤드리스 Chrome 스크린샷으로 확인함. 헤드리스에서는 rAF가 거의 돌지 않으므로 `ff`로 시간을 진행시키고 `--virtual-time-budget`은 작게(300~500) 둘 것. 매번 **새 `--user-data-dir`** 을 써야 오래된 JS 캐시를 피할 수 있음.

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --user-data-dir="$(mktemp -d)" --window-size=720,1280 --virtual-time-budget=400 \
  --screenshot=out.png "http://127.0.0.1:8765/index.html?scene=game&char=bujang&auto=2&ff=4.35"
```

## 배포

- JS나 에셋을 고치면 `index.html`의 `?v=N`을 올릴 것(방문자 캐시 갱신).
- 이 저장소의 git 작성자는 `YANGNYOUNG` / GitHub noreply 이메일(로컬 설정). 개인 이메일을 커밋에 넣지 말 것.
- 이 머신에는 GitHub 인증 정보와 `gh`가 없음. push는 사용자가 VSCode나 터미널에서 직접 함.
- `test.py`는 게임과 무관한 빈 파일이라 커밋하지 않음.

## 남은 과제

- 사운드가 아직 첫 버전의 칩튠 B급 톤임. 새 화이트 톤에 맞출지 사용자 확인 필요.
- 정시 퇴근 엔딩 슬라이드(`clockout`)는 이미지 안의 문구와 「定時退社。」 박스가 겹쳐 보일 수 있음.
- 실제 휴대폰 터치와 오디오 확인 미완료.
- 확장 아이디어: 나머지 6명 캐릭터(포즈 컷 필요), 미니게임 모음 요소.
