// ─────────────────────────────────────────────────────────────
//  AFTER 6 — 게임 기획 데이터
//  캐릭터 / 구종 / 대사 / 밸런스 수치는 전부 여기서 조정합니다.
//  화면 문구는 일본어 + 영어 (브랜드 톤: 野球は、本気の仕事だ。)
// ─────────────────────────────────────────────────────────────

const W = 720;   // 논리 해상도 (세로 9:16)
const H = 1280;

const BRAND = {
  blue: '#0065F7',
  charcoal: '#333E46',
  orange: '#FF915A',
  sky: '#6CBDFF',
  green: '#5CFF68',
  white: '#FFFFFF',
  ink: '#1E252B',
  grey: '#8A96A3',
  line: '#D9E0EA',
  studio: '#EEF2F9',   // 스토리보드 배경색 (블루그레이 스튜디오)
  studio2: '#DCE4F1',
  red: '#E9503A',      // 도장
};

const FONT = {
  en: '"Outfit", "Helvetica Neue", Arial, sans-serif',
  jp: '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif',
};

// 스탯: 1~5
//  overtime(야근 내성) → 카페인(목숨) 개수
//  nunchi(눈치)        → 타이밍 판정 범위
//  hoesik(회식력)      → 점수 배율(파워)
//  abu(아부력)         → 필살 게이지 충전 속도
const STAT_LABELS = [
  { key: 'overtime', jp: '残業耐性', en: 'STAMINA' },
  { key: 'nunchi', jp: '空気読み', en: 'EYE' },
  { key: 'hoesik', jp: '飲み会力', en: 'POWER' },
  { key: 'abu', jp: 'ゴマすり', en: 'CHARM' },
];

const CHARACTERS = [
  {
    id: 'bujang',
    jp: '部長',
    en: 'BUCHO',
    role: 'GENERAL MANAGER',
    trait: '典型的な部長',
    stats: { overtime: 5, nunchi: 2, hoesik: 5, abu: 2 },
    special: { jp: '却下フルスイング', en: 'REJECTION FULL SWING', quote: '…この球、やり直し。' },
    lines: {
      intro: '今日も決裁が山積みだな。',
      hit: ['うむ、悪くない。', 'これが年の功だ。', '報告は簡潔に!'],
      hr: ['昔はな、私も…', '今期の実績はこれで決まりだ。'],
      miss: ['…今のは議事録から消しておけ。', '球が報告ルートを無視した。', '再提出だ。'],
      win: 'さあ、皆帰ろう。…私が先に。',
      lose: '…今日は全員残業だ。',
    },
  },
  {
    id: 'chajang',
    jp: '次長',
    en: 'JICHO',
    role: 'DEPUTY MANAGER',
    trait: '神経質で几帳面',
    stats: { overtime: 3, nunchi: 5, hoesik: 3, abu: 3 },
    special: { jp: '誤字脱字チェック打法', en: 'TYPO CHECK STRIKE', quote: '…3行目、スペースが違います。' },
    lines: {
      intro: '誤差は0.03秒以内で。',
      hit: ['誤差の範囲内です。', '計算通りですね。', '基準を満たしています。'],
      hr: ['予測飛距離と完全に一致。', 'これくらいは基本です。'],
      miss: ['…今の判定基準は曖昧でした。', '投手の書式が間違っています。', '再検討が必要です。'],
      win: '定時退社。1秒の誤差もありません。',
      lose: '…残業理由書を作成します。',
    },
  },
  {
    id: 'sinip',
    jp: '新人',
    en: 'SHINJIN',
    role: 'ROOKIE',
    trait: '熱血 + イケメン',
    stats: { overtime: 3, nunchi: 2, hoesik: 3, abu: 5 },
    special: { jp: '定時退社スマッシュ', en: 'CLOCK-OUT SMASH', quote: '先輩! 18時ぴったりに帰ります!!' },
    lines: {
      intro: '精一杯頑張ります!!',
      hit: ['先輩、見ましたか!!', '教わった通りです!', '情熱!! 情熱!!'],
      hr: ['これがZ世代のスイングです!!', '部長!! ホームラン打ちました!!'],
      miss: ['申し訳ありません!! もう一度!!', 'あっ…メモします!', '私の不徳の致すところです!!'],
      win: 'お疲れ様でした!!(もうエレベーター)',
      lose: '…先輩方のコーヒー買ってきます。',
    },
  },
];

// 투수: 캐릭터 시트의 '계장 (다부진 체격 + 스포츠광)' 뒷모습
const PITCHER = { jp: '係長', en: 'PITCHER' };

// 구종 = 업무 유형
//  profile: 공의 시간-위치 곡선 / bend: 휘는 정도(px)
const PITCHES = {
  normal: { jp: '通常業務', en: 'ROUTINE TASK', dur: 1000, profile: 'straight', bend: 0 },
  slider: { jp: '差し戻しスライダー', en: 'SEND-BACK SLIDER', dur: 1100, profile: 'straight', bend: 150 },
  bomb: { jp: '金曜夕方の爆弾', en: 'FRIDAY 5PM BOMB', dur: 1600, profile: 'bomb', bend: -60 },
  call: { jp: '「ちょっといい?」', en: 'GOT A MINUTE?', dur: 1750, profile: 'call', bend: 40 },
};

// 판정별 문구
const JUDGE = {
  hr: { en: 'HOME RUN.', jp: '即、決裁。', sfx: 'カキーン!!' },
  special: { en: 'SPECIAL.', jp: '', sfx: 'ドーン!!' },
  hit: { en: 'NICE HIT.', jp: '無難な処理。', sfx: 'カキン!' },
  foul: { en: 'FOUL.', jp: '検討します。', sfx: 'チッ' },
  whiff: { en: 'SWING & MISS.', jp: '却下。', sfx: 'スカッ…' },
  looking: { en: 'STRIKE.', jp: '既読スルー。', sfx: '' },
};

const BALANCE = {
  quota: 4000,              // 하루 목표 실적
  pitchesPerDay: 18,        // 09:00 → 18:00, 공 하나당 30분
  minutesPerPitch: 30,
  overtimePitches: 3,       // 연장전(야근) 기회
  startHour: 9,
  lunchHour: 12,
  endHour: 18,
  // 판정 범위 (ms, 눈치 보정 전)
  window: { perfect: 45, good: 100, foul: 165 },
  nunchiBase: 0.8, nunchiStep: 0.1,   // 배율 = 0.8 + 0.1 × 눈치
  powerBase: 0.8, powerStep: 0.1,     // 배율 = 0.8 + 0.1 × 회식력
  score: { hr: 500, hit: 200, foul: 30, special: 1500 },
  comboStep: 0.05, comboCap: 10,      // 콤보당 +5%, 최대 +50%
  gauge: { hr: [12, 4], hit: [8, 3], foul: [3, 0] }, // [기본, 아부력당]
  ringMs: 550,              // 타이밍 링이 나타나는 시간
  calibrationMs: 0,         // 입력 지연 보정
  speedupPerDay: 0.2,       // 하루가 지날수록 최대 20% 빨라짐
  overtimeSpeed: 0.78,
  grades: [[9000, 'S'], [7000, 'A'], [5000, 'B'], [3000, 'C'], [0, 'D']],
};

// 시간대별 구종 가중치
function pitchWeights(index, overtime) {
  if (overtime) return { normal: 1, slider: 3, bomb: 3, call: 3 };
  if (index < 3) return { normal: 1 };
  if (index < 9) return { normal: 4, slider: 3, bomb: 2, call: 1 };
  return { normal: 2, slider: 3, bomb: 3, call: 2 };
}

// 실황 해설
const COMMENTARY = {
  start: ['さあ、業務開始です。いや、試合開始です。', '9時ちょうど。社員たちの目つきが違います。'],
  hr: ['入った!! 社内報に載るホームランです!', '即決裁!! 即決裁です!!', 'この飛距離、人事評価に反映すべきです。'],
  hit: ['見事。これが「定時前の集中力」です。', '締切5分前のようなタイミング。', '無難な処理。社会人の美徳です。'],
  foul: ['ひとまず保留。社会人の基本です。', '「前向きに検討します」という意味ですね。'],
  miss: ['あぁ…決裁が却下されました。', '今の球、CCにも入っていない業務でした。', 'カフェインが抜けていく音がします。'],
  looking: ['見ているだけでした。既読スルーです。', '返信漏れ。これは痛い。'],
  call: ['出た!! 退勤直前の「ちょっといい?」!'],
  bomb: ['金曜17時の業務爆弾です!'],
  lunch: ['昼休み。アメリカーノでカフェイン補給!'],
  overtime: ['18時…目標未達。延長戦、いや残業です。'],
  special: ['あ、あれは…!! 伝説の必殺技!!'],
  armed: ['必殺待機。次の球はスローモーション!'],
};

// 결과 칭호
function pickTitle(r) {
  if (r.ending === 'burnout') return '燃え尽き職人';
  if (r.homeruns >= 6) return '社内ホームラン王';
  if (r.ending === 'kaltoe' && r.grade === 'S') return '伝説の定時退社王';
  if (r.ending === 'kaltoe') return '定時退社の妖精';
  if (r.ending === 'overtime_clear') return '残業明けの帰宅者';
  if (r.maxCombo >= 6) return 'コンボ型人材';
  return '残業の化身';
}

// 장면 전환 카드 (스토리보드 이미지)
const SLIDES = {
  start: { img: 'elevator', jp: '出勤。', en: '09:00 — PLAY BALL' },
  lunch: { img: 'desk', jp: '昼休み。', en: 'LUNCH BREAK — COFFEE +1' },
  overtime: { img: 'clock', jp: '残業。', en: 'OVERTIME — 3 MORE PITCHES' },
};

const ENDINGS = {
  kaltoe: { img: 'clockout', reportImg: 'diamond', jp: '定時退社。', en: 'SEE YOU AFTER 6.', stamp: '承認', pose: 'win' },
  overtime_clear: { img: 'clock', reportImg: 'clock', jp: '残業クリア。', en: 'OVERTIME CLEARED', stamp: '承認', pose: 'win' },
  overtime_fail: { img: 'meeting', reportImg: 'meeting', jp: '残業確定。', en: 'OVERTIME CONFIRMED', stamp: '却下', pose: 'lose' },
  burnout: { img: 'empty', reportImg: 'empty', jp: '早退。', en: 'BURNOUT — LEFT EARLY', stamp: '却下', pose: 'lose' },
};

// 결과 인서트 컷 (스토리보드 이미지)
const INSERTS = {
  hr: 'impact',
  special: 'swing',
  whiff: 'papers',
  looking: 'strike',
};
