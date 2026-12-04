# AFTER 6 — 60 seconds to clock-out

사회인 야구팀 **after 6**(퇴근 후 야구를 '진지한 업무'로 대하는 직장인 팀) 브랜딩용 PC 게임. 디자인 전공 친구의 학교 과제(GRAPHIC DESIGN 2: AI LAB)이고, PT에서 1분 동안 시연한다.

- `README.md`는 친구(디자이너)용으로 짧게 유지한다. 개발 정보는 이 파일에 적는다.
- 저장소: https://github.com/1sunJ/after-6-ny (원격 이름 `mine`). `origin`은 친구 저장소(YANGNYOUNG/baseball-game)이고 push하지 않는다.
- 배포: GitHub Pages(`main` / root) → **https://after6.sunlab.io.kr** (`CNAME`, 사용자가 GitHub에서 직접 만듦. 지우지 말 것). GitHub 웹에서 직접 커밋하는 일이 있으니 push 전에 `git fetch mine` 후 필요하면 rebase.
- 예전 모바일·일본어 버전은 친구 요청으로 지웠다. 버전을 나누지 않고 이 게임 하나만 관리한다(예전 코드는 git 기록 f02f6b8에 남아 있음).

## 구조

- DOM + CSS + 바닐라 JS, 클래식 `<script>`(전역 공유). 1920×1080 고정 스테이지를 화면에 맞춰 축소한다. 빌드 도구 없음.
- 흐름: 타이틀 → 선발 사원 선택 → 업무 미니게임 5개(09:00 엘리베이터, 10:30 기획안 타격, 13:00 회의 눈싸움, 15:00 결재 캐치, 17:59 정시 퇴근) → 18:00 피날레 홈런 타석 → 업무 성과 보고서.
- 문구·난이도는 전부 `js/config.js`(`BRAND`, `PLAYERS`, `TASKS`, `UI`, `FINALE`, `GRADES`, `TUNE`).
- 파일: `js/games.js` 미니게임 5개, `js/scenes.js` 타이틀·선택·업무 지시 카드·도장·피날레·보고서, `js/core.js` 배율·루프·입력·Doll, `js/audio.js` Web Audio 합성 BGM·효과음, `js/editor.js`+`js/custom.js` 편집 모드, `css/style.css`.
- 에셋: `assets/chars/{bujang,chajang,sinip}/` 포즈 6종(차장·신입은 원본 해상도가 낮다, 약 600px), `assets/photo/NN.jpg`, `assets/props/`, `assets/brand/`, `assets/fonts/`.
- 실패해도 다음 업무로 넘어가고, 실패 장면에도 따로 개그 문구가 있다. 전체 약 55초.

## 지켜야 할 것

- **톤:** "상황은 허접하게, 만듦새는 진지하게". 실사 컷아웃만 일부러 뻣뻣한 종이인형처럼 움직이고(`js/core.js`의 `hop`), 타이포·전환·여백은 브랜드 가이드대로 깔끔하게.
- **발표용:** 실패해도 다음 업무로 넘어가야 한다. 이 동작을 깨지 말 것.
- **언어:** 화면 문구는 영어 위주. 한국어는 선발 카드의 설명(포지션·특기 값, 대사)만. 선발 카드 직함도 영어(Manager/Deputy/Rookie, `roleEn`)이고 번호는 안 보인다. 일본어는 쓰지 않는다.
- **서체:** 브랜드 서체 Altotype은 웹 폰트로 쓸 수 없다. 타이틀의 'game day!!'는 포스터에서 오려낸 이미지(`assets/brand/gameday.png`). 초록 띠의 a f t e r s i x 와 눈금 숫자는 포스터에서 한 글자씩 오려낸 이미지(`assets/brand/glyph/`, `core.js`의 `glyphs()`·`GLYPH` 폭 비율, 초록 배경 전용 색). 그 밖의 영문은 Outfit, 한글은 Pretendard(둘 다 OFL, 파일 포함).
- **로고:** Figma `Logo` 프레임(13:67)에서 받은 SVG(`assets/brand/`). 로고가 바뀌면 이 프레임을 다시 받는다.
- **보고서:** Figma 'work activity analysis' 노트 시안을 화면 가득 따른다(선수 카드는 친구 요청으로 뺐다). 내용은 전부 실제 플레이 기록이다: 각 게임이 `{ ok, q(0~1 잘한 정도), note(요약 구), shots(서류 3장) }`을 돌려주고 피날레가 `swings`를 돌려준다 → `scenes.js`의 `playLog()`가 요약 문장·게임 이름별 성공/실패 막대·타율·분포도(플레이 하나 = 타구 하나)를 만든다. 게임을 고치면 이 기록도 같이 맞춘다.
- **브랜드 색:** 블루 #0065F7, 차콜 #333E46, 오렌지 #FF915A, 스카이 #6CBDFF, 그린 #5CFF68. 반려 도장만 레드 #E5322D.
- `_raw/`(Figma 원본)는 git에 올리지 않는다.

## 편집 모드

- `js/editor.js`: E로 켜는 디자이너용 편집 모드. 요소의 선택자(장면 클래스부터 이어진 클래스 경로)에 `translate`·`font-size`·`scale`·`letter-spacing`·`line-height`를 `!important`로 덮어쓴다.
- 결과는 `js/custom.js`의 `CUSTOM` 객체(선택자 → 속성)로 저장되고, 게임 시작 시 `<style id="custom-style">`로 적용된다. 친구가 이 파일을 직접 고칠 수 있다.
- 편집 중에는 `Clock.pause()`로 게임 시간이 멈춘다. 게임 타이밍 코드는 `performance.now()` 대신 `Clock.now()`를, 대기는 `wait()`(일시정지 반영)를 쓸 것.
- 요소의 클래스 이름이나 DOM 구조(부모-자식 관계)를 바꾸면 `custom.js`의 해당 선택자가 더 이상 맞지 않는다. 바꿀 땐 `custom.js`도 같이 고친다. 선택자는 `#stage > .장면 > .요소 > ...` 형태의 직계 자식 경로다.
- `translate`는 CSS 위치에 더해지는 이동량이다. CSS에서 그 요소의 위치를 바꾸면 수정값과 합쳐진 결과가 달라지니 둘을 같이 본다.
- 열기: E 키(한글 입력 상태의 ㄷ 포함) 또는 주소에 `&edit=1`. 수정은 브라우저 localStorage(`after6-custom-draft`)에 임시 저장되고, S를 눌러야 `custom.js`로 내려받아진다.

### 친구가 custom.js를 주면 (작업 순서)

1. 받은 파일 내용을 `js/custom.js`에 그대로 덮어쓴다(`const CUSTOM = {...}` 형식인지 확인).
2. 로컬 서버를 켜고 수정된 선택자가 있는 장면을 헤드리스로 찍어 확인한다. 선택자의 장면 클래스로 장면을 찾는다: `.title`/`.select` = 주소 옵션 없이 시작, `.intro`·`.g-elevator` 등 = `?from=1~5`, `.finale-card`·`.pitch` = `?from=finale`, `.report-scene` = `?from=report`.
3. 각 선택자가 실제 요소에 걸리는지 본다: 해당 장면에서 `document.querySelectorAll(선택자).length > 0` (tools/edit.mjs의 eval).
4. 겹침·화면 밖으로 나감이 없으면 커밋하고 `git fetch mine` → `git push mine main`.

## Figma

- 파일 키 `fp66jkRezX9ylidOwjVSld`. `인물별`(4:2) 포즈 컷, `캐릭터 시트`(1:33), `설명`(1:149) 브랜드 컬러·서체, 포스터(1:240, 통이미지), `Logo`(13:67).
- 스토리보드 프레임 27 = 1:54, 28 = 1:77, 25 = 1:103, 26 = 1:126, 22 = 1:197, 23 = 1:209, 24 = 1:226. 사진은 `assets/photo/NN.jpg`(번호 = 스토리보드 번호).

## 테스트

```bash
python -m http.server 8765 --bind 127.0.0.1
```

- `?auto=1` 자동 플레이, `?from=3` 3번째 업무부터, `?from=finale`, `?from=report&ok=10100&hr=0`, `&char=bujang|chajang|sinip`, `&edit=1` 편집 모드 자동 켜기.
- 화면 확인은 헤드리스 Chrome(CDP) 스크린샷으로 한다(`tools/`, Node 22 내장 WebSocket 사용, Chrome 경로는 Windows 기준). 파일 더블클릭(file://)으로도 실행된다.
  - `node tools/shot.mjs <url> <출력폴더> '[[ms,"shot","이름"],[ms,"key","Space"]]'` 시간별 스크린샷·키 입력
  - `node tools/edit.mjs <url> <출력폴더> '[[ms,"key","KeyE"],[ms,"click",x,y],[ms,"drag",x1,y1,x2,y2],[ms,"wheel",x,y,dy,"shift"],[ms,"eval","js식"],[ms,"shot","이름"]]'` 편집 모드·마우스 테스트
  - `python tools/sheet.py <폴더> <접두어>` 스크린샷을 12장씩 한 장으로 모아 보기
  - 장면 전환이 겹치는 테스트는 동시에 돌리지 말고 하나씩 돌린다.
