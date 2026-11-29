# AFTER 6 — 60 seconds to clock-out

사회인 야구팀 **after 6**(퇴근 후 야구를 '진지한 업무'로 대하는 직장인 팀) 브랜딩용 PC 게임. 디자인 전공 친구의 학교 과제(GRAPHIC DESIGN 2: AI LAB)이고, PT에서 1분 동안 시연한다.

- 실행·흐름·고치는 곳은 `README.md`를 볼 것.
- 저장소: https://github.com/1sunJ/after-6-ny (원격 이름 `mine`). `origin`은 친구 저장소(YANGNYOUNG/baseball-game)이고 push하지 않는다.
- 예전 모바일·일본어 버전은 친구 요청으로 지웠다. 버전을 나누지 않고 이 게임 하나만 관리한다(예전 코드는 git 기록 f02f6b8에 남아 있음).

## 구조

- DOM + CSS + 바닐라 JS, 클래식 `<script>`(전역 공유). 1920×1080 고정 스테이지를 화면에 맞춰 축소한다. 빌드 도구 없음.
- 흐름: 타이틀 → 선발 사원 선택 → 업무 미니게임 5개(09:00 엘리베이터, 10:30 기획안 타격, 13:00 회의 눈싸움, 15:00 결재 캐치, 17:59 정시 퇴근) → 18:00 피날레 홈런 타석 → 업무 성과 보고서.
- 문구·난이도는 전부 `js/config.js`(`BRAND`, `PLAYERS`, `TASKS`, `UI`, `FINALE`, `GRADES`, `TUNE`).

## 지켜야 할 것

- **톤:** "상황은 허접하게, 만듦새는 진지하게". 실사 컷아웃만 일부러 뻣뻣한 종이인형처럼 움직이고(`js/core.js`의 `hop`), 타이포·전환·여백은 브랜드 가이드대로 깔끔하게.
- **발표용:** 실패해도 다음 업무로 넘어가야 한다. 이 동작을 깨지 말 것.
- **언어:** 화면 문구는 영어 위주. 한국어는 선발 카드의 직함(부장/차장/신입)과 설명(포지션·특기 값, 대사)만. 일본어는 쓰지 않는다.
- **서체:** 브랜드 서체 Altotype은 웹 폰트로 쓸 수 없다. 타이틀의 'game day!!'는 포스터에서 오려낸 이미지(`assets/brand/gameday.png`), 영문은 Outfit, 한글은 Pretendard(둘 다 OFL, 파일 포함).
- **로고:** Figma `Logo` 프레임(13:67)에서 받은 SVG(`assets/brand/`). 로고가 바뀌면 이 프레임을 다시 받는다.
- **보고서:** Figma 'work activity analysis' 노트 시안을 화면 가득 따른다(선수 카드는 친구 요청으로 뺐다).
- **브랜드 색:** 블루 #0065F7, 차콜 #333E46, 오렌지 #FF915A, 스카이 #6CBDFF, 그린 #5CFF68. 반려 도장만 레드 #E5322D.
- `_raw/`(Figma 원본)는 git에 올리지 않는다.

## 편집 모드

- `js/editor.js`: E로 켜는 디자이너용 편집 모드. 요소의 선택자(장면 클래스부터 이어진 클래스 경로)에 `translate`·`font-size`·`scale`·`letter-spacing`·`line-height`를 `!important`로 덮어쓴다.
- 결과는 `js/custom.js`의 `CUSTOM` 객체(선택자 → 속성)로 저장되고, 게임 시작 시 `<style id="custom-style">`로 적용된다. 친구가 이 파일을 직접 고칠 수 있다.
- 편집 중에는 `Clock.pause()`로 게임 시간이 멈춘다. 게임 타이밍 코드는 `performance.now()` 대신 `Clock.now()`를, 대기는 `wait()`(일시정지 반영)를 쓸 것.
- 요소의 클래스 이름을 바꾸면 `custom.js`의 해당 수정이 더 이상 적용되지 않는다. 클래스를 바꿀 땐 `custom.js`도 같이 고친다.

## Figma

- 파일 키 `fp66jkRezX9ylidOwjVSld`. `인물별`(4:2) 포즈 컷, `캐릭터 시트`(1:33), `설명`(1:149) 브랜드 컬러·서체, 포스터(1:240, 통이미지), `Logo`(13:67).
- 스토리보드 프레임 27 = 1:54, 28 = 1:77, 25 = 1:103, 26 = 1:126, 22 = 1:197, 23 = 1:209, 24 = 1:226. 사진은 `assets/photo/NN.jpg`(번호 = 스토리보드 번호).

## 테스트

```bash
python -m http.server 8765 --bind 127.0.0.1
```

- `?auto=1` 자동 플레이, `?from=3` 3번째 업무부터, `?from=finale`, `?from=report&ok=10100&hr=0`, `&char=bujang|chajang|sinip`.
- 화면 확인은 헤드리스 Chrome(CDP) 스크린샷으로 한다. 파일 더블클릭(file://)으로도 실행된다.
