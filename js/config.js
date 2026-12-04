/* =========================================================
   after 6 — 60 seconds to clock-out
   화면에 나오는 문구·캐릭터·타이밍은 전부 이 파일에서 고친다.
   화면 문구는 영어가 기본이다. 선발 카드 설명(포지션·특기 값, 대사)만 한국어.
   ========================================================= */

const BRAND = {
  blue: '#0065F7',
  charcoal: '#333E46',
  orange: '#FF915A',
  sky: '#6CBDFF',
  green: '#5CFF68',
  slogan: 'Baseball is<br>serious business.', // 타이틀 화면 슬로건 (<br> = 줄바꿈)
  sloganEn: 'BASEBALL IS SERIOUS BUSINESS',
  league: 'AFTER HOURS BASEBALL LEAGUE',
  sub: '60 SECONDS TO CLOCK-OUT',
  season: '2026 SEASON',
};

/* 선발 사원(플레이어 캐릭터). 포즈 이미지는 assets/chars/<id>/
   roleEn = 선발 카드·보고서의 영문 직함, en = 카드 위 작은 영문 직함, role = 한국어 직함(지금은 화면에 안 씀)
   pos·skill·quote = 선택 카드 설명(한국어), posEn = 보고서 선수 카드용 영문 포지션 */
const PLAYERS = [
  {
    id: 'bujang', no: '04', role: '부장', roleEn: 'Manager', en: 'GENERAL MANAGER',
    pos: '4번 타자 · 1루수', posEn: 'Cleanup · 1st Base', skill: '결재 속도 리그 1위',
    quote: '“라떼는 맨손으로 받았어.”',
  },
  {
    id: 'chajang', no: '02', role: '차장', roleEn: 'Deputy', en: 'DEPUTY MANAGER',
    pos: '포수', posEn: 'Catcher', skill: '엑셀 함수로 볼 배합',
    quote: '“그 공, 수식이 틀렸네요.”',
  },
  {
    id: 'sinip', no: '09', role: '신입', roleEn: 'Rookie', en: 'NEW RECRUIT',
    pos: '대주자', posEn: 'Pinch Runner', skill: '엘리베이터까지 4.2초',
    quote: '“열정은 있습니다. 경험은 없습니다.”',
  },
];

/* 미니게임 5개. 순서 = 하루 일과 순서 */
const TASKS = [
  {
    id: 'elevator', time: '09:00', title: 'Morning Elevator', cmd: 'SLIDE!', en: 'BEAT THE DOORS',
    short: 'elevator',
    hint: 'in the green zone — slide in before the doors close',
    zone: 'SLIDE ZONE', now: 'NOW!',
    win: 'SAFE. Not late.',
    lose: ['OUT. Next elevator in 4 minutes.', 'OUT. The elevator waits for no one.'],
  },
  {
    id: 'papers', time: '10:30', title: 'Proposal Review', cmd: 'HIT IT!', en: 'SEND IT BACK',
    short: 'proposals',
    hint: 'when a file hits the ring',
    // 날아오는 기획안 3장: 파일명, 표지의 버전 라벨(<s>…</s> = 취소선)
    files: [
      { name: 'proposal_v1.pptx', ver: 'v1' },
      { name: 'proposal_FINAL.pptx', ver: 'FINAL' },
      { name: 'proposal_FINAL_real(2).pptx', ver: '<s>FINAL</s> REAL FINAL (2)' },
    ],
    doc: { kicker: 'Q4 STRATEGY', title: 'Proposal', kpi: '+120%', foot: 'CONFIDENTIAL' },
    win: '3 of 3 processed. Zero rejections.',
    partial: '{n} processed. The rest is tomorrow’s problem.',
    lose: 'Missed them all. Please resubmit.',
  },
  {
    id: 'meeting', time: '13:00', title: 'Weekly Meeting', cmd: 'DON’T BLINK', en: 'STARING CONTEST',
    short: 'meeting',
    hint: 'Don’t press anything',
    talk: ['…so this quarter’s target is', '…120% revenue. And', '…everyone clear?'],
    after: '…good.',
    pings: [
      { app: 'KakaoTalk', text: 'game tonight 7pm. bring the bat', t: 0.9 },
      { app: 'Outlook', text: 'RE: RE: RE: Meeting notes (URGENT)', t: 2.0 },
      { app: 'Battery', text: '5% left — charge now', t: 3.1 },
    ],
    win: 'Good eyes. You’re starting tonight.',
    lose: 'Blinked. You’re taking the minutes.',
  },
  {
    id: 'catch', time: '15:00', title: 'Urgent Sign-off', cmd: 'CATCH!', en: 'GLOVE UP',
    short: 'sign-off',
    hint: 'right under the shadow',
    tag: 'SIGN ASAP',
    win: 'Nice catch. Signed.',
    lose: 'Dropped. It’s under the boss’s desk now.',
  },
  {
    id: 'clock', time: '17:59', title: 'Clock Out', cmd: '18:00 SHARP!', en: 'ON THE DOT',
    short: 'clock-out',
    hint: 'at exactly 18:00:00',
    win: 'Clocked out on time. Off by {err}s.',
    early: 'Left early. HR has been notified.',
    late: '“Hey, got a minute?”',
  },
];

/* 게임 화면에 들어가는 작은 문구 */
const UI = {
  loading: 'LOADING — GETTING READY FOR WORK',
  start: 'CLOCK IN',
  selKicker: 'STARTING LINEUP',
  selTitle: 'Pick today’s starter',
  selMove: 'SELECT',
  selOk: 'CONFIRM',
  posLabel: 'POSITION',
  skillLabel: 'SKILL',
  starter: ['STARTER', 'CONFIRMED'],
  approved: ['APPROVED', 'SIGNED'],
  rejected: ['REJECTED', 'RESUBMIT'],
  miniOk: 'OK',
  miniNg: 'NG',
  approval: 'SIGN',
  workOrder: 'WORK ORDER',
  deadline: 'DEADLINE',
  now: 'now',
  clockLabel: ['COUNTDOWN TO', 'CLOCK-OUT'],
  again: 'ONE MORE.',
  strikeout: 'Struck out. Baseball goes on anyway.',
  restart: 'CLOCK IN AGAIN',
};

const FINALE = {
  big1: 'CLOCK OUT.', big2: 'GAME ON!!', kr: 'Work’s over. Game’s on.',
  cuts: [
    { photo: '13', text: '18:01  ASSEMBLE' },
    { photo: '16', text: '18:05  GEAR: APPROVED' },
    { photo: '14', text: '18:10  GAME FACE: APPROVED' },
  ],
  pitchTitle: 'FINAL TASK',
  pitchEn: 'HIT IT OUT OF THE OFFICE',
  strike: 'Strike. Again.',
  homerun: 'Today’s work — out of the park.',
};

/* 성과 보고서 등급 (처리한 업무 수 + 홈런 여부) */
const GRADES = [
  { min: 6, grade: 'S', title: 'Employee of the Year', note: 'Also league MVP. Salary talks: you win.' },
  { min: 5, grade: 'A', title: 'Ace Employee', note: 'Report to the mound next week.' },
  { min: 4, grade: 'B', title: 'Fighting for a Spot', note: 'Great swing. Report needs work.' },
  { min: 2, grade: 'C', title: 'On the Bench', note: 'Bring water tomorrow.' },
  { min: 0, grade: 'D', title: 'Minor League', note: 'Still full-time. Baseball goes on.' },
];

/* 판정·속도 (숫자가 클수록 쉬움) */
const TUNE = {
  hitWindow: 0.16,      // 서류 타격 허용 오차(초)
  catchRange: 120,      // 캐치 허용 거리(px)
  clockPerfect: 0.15,   // 정시 퇴근: 이 안이면 성공
  clockOk: 0.35,
  homerunWindow: 0.2,   // 마지막 홈런 허용 오차(초)
};
