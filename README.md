# AFTER 6 — game day!!

> 野球は、本気の仕事だ。 BASEBALL IS SERIOUS BUSINESS.

사회인 야구팀 **AFTER 6** 브랜딩용 원버튼 타격 웹 게임 (프로토타입).
하루 근무(09:00–18:00)가 한 경기이고, 날아오는 '업무'(공)를 쳐서 목표 실적을 채우면 칼퇴합니다.

## 플레이 방법

- 공이 **초록 링(決裁)** 에 닿는 순간 화면 탭 (PC: 스페이스바)
- 필살 게이지가 차면 오른쪽 아래 **必殺** 버튼 (PC: S 키)
- 헛스윙·스트라이크 → 카페인 -1, 카페인 0 → 번아웃 조퇴
- 12:00 점심시간에 카페인 +1
- 18:00에 목표 실적 미달이면 **연장전(야근)** 3구

## 로컬 실행

이미지 처리 때문에 파일을 더블클릭하지 말고 로컬 서버로 여세요.

```bash
cd baseball-game
python3 -m http.server 8765
# 브라우저에서 http://127.0.0.1:8765
```

## 파일 구조

| 파일 | 내용 |
|---|---|
| `js/config.js` | **기획 데이터**: 캐릭터, 스탯, 필살기, 대사(일본어), 구종, 해설, 밸런스 수치, 장면별 이미지 |
| `js/scenes.js` | 화면: 타이틀 / 선수 선택 / 경기 / 本日の業務成績(성적표) |
| `js/fx.js` | 연출: 하이라이트 박스, 아날로그 시계, 효과음 글자, 서류 파티클, 도장 |
| `js/audio.js` | 임시 BGM·효과음 (Web Audio로 직접 합성, 외부 음원 없음) |
| `js/assets.js` | Figma 이미지 로딩·여백 자르기 |
| `assets/chars/{bujang,chajang,sinip}/` | 포즈 6종: idle / swing / miss / special / win / lose |
| `assets/pitcher/` | 투수 (계장 뒷모습) |
| `assets/scenes/` | Figma 스토리보드(프레임 25–28) 이미지: 출근·홈런 리플레이·필살기·엔딩 등 |

캐릭터를 추가하려면 `assets/chars/<id>/`에 포즈 PNG 6장(투명 배경)을 넣고 `config.js`의 `CHARACTERS`에 항목을 추가하면 됩니다.

## GitHub Pages 배포

1. GitHub에서 새 저장소 생성 (예: `after6-game`, Public)
2. 이 폴더를 push

   ```bash
   git init
   git add .
   git commit -m "AFTER 6 prototype"
   git branch -M main
   git remote add origin https://github.com/<계정>/after6-game.git
   git push -u origin main
   ```

3. 저장소 **Settings → Pages → Build and deployment**
   Source: `Deploy from a branch`, Branch: `main` / `(root)` → Save
4. 1~2분 뒤 `https://<계정>.github.io/after6-game/` 에서 플레이

## 디자인 톤

화이트/블루그레이 스튜디오 배경 + 블루 타이포 + 네온 그린 포인트 (스토리보드 프레임 25–28 기준).
화면 문구는 일본어 + 영어.

## 사용 폰트 (Google Fonts, 모두 OFL 라이선스)

- Outfit — 영문 헤드라인·숫자 (브랜드 폰트 Altotype 대체용 기하학 산세리프)
- Noto Sans JP — 일본어 전체

코드를 고친 뒤 배포할 때는 `index.html`의 `?v=2`를 `?v=3`처럼 올려야 방문자 브라우저 캐시가 갱신됩니다.

## 테스트용 URL 옵션

- `?scene=select` / `?scene=game&char=chajang` / `?scene=result`: 특정 화면으로 바로 이동
- `&auto=1`: 자동 플레이 (`&auto=2`: 항상 퍼펙트)
- `&ff=10`: 10초 빨리감기
- `&gauge=100`: 필살 게이지 가득
- `&quota=99999`: 목표 실적 변경
