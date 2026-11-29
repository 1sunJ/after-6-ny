/* =========================================================
   after 6 — 퇴근까지 60초
   화면에 나오는 문구·캐릭터·타이밍은 전부 이 파일에서 고친다.
   ========================================================= */

const BRAND = {
  blue: '#0065F7',
  charcoal: '#333E46',
  orange: '#FF915A',
  sky: '#6CBDFF',
  green: '#5CFF68',
  slogan: '야구는 아주 중요한 업무다.',
  sloganEn: 'BASEBALL IS SERIOUS BUSINESS',
  league: 'AFTER HOURS BASEBALL LEAGUE',
};

/* 선발 사원(플레이어 캐릭터). 포즈 이미지는 assets/chars/<id>/ */
const PLAYERS = [
  {
    id: 'bujang', no: '04', role: '부장', en: 'GENERAL MANAGER',
    pos: '4번 타자 · 1루수', skill: '결재 속도 리그 1위',
    quote: '“라떼는 맨손으로 받았어.”',
  },
  {
    id: 'chajang', no: '02', role: '차장', en: 'DEPUTY MANAGER',
    pos: '포수', skill: '엑셀 함수로 볼 배합',
    quote: '“그 공, 수식이 틀렸네요.”',
  },
  {
    id: 'sinip', no: '09', role: '신입', en: 'NEW RECRUIT',
    pos: '대주자', skill: '엘리베이터까지 4.2초',
    quote: '“열정은 있습니다. 경험은 없습니다.”',
  },
];

/* 미니게임 5개. 순서 = 하루 일과 순서 */
const TASKS = [
  {
    id: 'elevator', time: '09:00', title: '출근 엘리베이터', cmd: '슬라이딩!', en: 'SLIDE IN',
    hint: '초록 구역에서 SPACE',
    win: '세이프. 지각 아님.',
    lose: ['아웃. 다음 엘리베이터는 4분 뒤.', '아웃. 엘리베이터는 기다려주지 않는다.'],
  },
  {
    id: 'papers', time: '10:30', title: '기획안 검토', cmd: '쳐내라!', en: 'HIT IT',
    hint: '서류가 링에 닿을 때 SPACE',
    files: ['기획안_v1.pptx', '기획안_최종.pptx', '기획안_진짜최종(2).pptx'],
    win: '3건 전부 처리. 반려율 0%.',
    partial: '{n}건 처리. 나머지는 내일의 나에게.',
    lose: '전부 놓쳤다. 다시 작성하세요.',
  },
  {
    id: 'meeting', time: '13:00', title: '주간 회의', cmd: '깜빡이지 마라', en: "DON'T BLINK",
    hint: '아무것도 누르지 마세요',
    talk: ['…그래서 이번 분기 목표는', '…매출 120%. 그리고', '…다들 이해했죠?'],
    pings: [
      { app: '카카오톡', text: '오늘 경기 몇 시야? 배트 챙겨', t: 0.9 },
      { app: 'Outlook', text: 'RE: RE: RE: 회의록 (긴급)', t: 2.0 },
      { app: '배터리', text: '5% 남음 — 지금 충전하세요', t: 3.1 },
    ],
    win: '좋은 눈빛이군. 선발 확정.',
    lose: '깜빡. 회의록 작성 담당이 되었습니다.',
  },
  {
    id: 'catch', time: '15:00', title: '급한 결재', cmd: '잡아라!', en: 'CATCH',
    hint: '그림자 밑에 있을 때 SPACE',
    win: '나이스 캐치. 결재 완료.',
    lose: '놓쳤다. 결재판은 부장님 책상 밑으로.',
  },
  {
    id: 'clock', time: '17:59', title: '정시 퇴근', cmd: '18:00 정각!', en: 'CLOCK OUT',
    hint: '18:00:00 에 정확히 SPACE',
    win: '정시 퇴근. 오차 {err}초.',
    early: '조기 퇴근 적발. 인사팀에 보고됨.',
    late: '“혹시 잠깐 시간 돼요?”',
  },
];

const FINALE = {
  big1: 'CLOCK OUT.', big2: 'GAME ON!!', kr: '퇴근. 그리고 경기 시작.',
  cuts: [
    { photo: '13', text: '18:01  집합' },
    { photo: '16', text: '18:05  장비 결재' },
    { photo: '14', text: '18:10  눈빛 승인' },
  ],
  pitchTitle: '마지막 업무: 홈런',
  pitchEn: 'LAST TASK — HIT IT OUT',
  strike: '스트라이크. 다시.',
  homerun: '오늘의 업무를 담장 밖으로.',
};

/* 성과 보고서 등급 (처리한 업무 수 + 홈런 여부) */
const GRADES = [
  { min: 6, grade: 'S', title: '올해의 사원 겸 MVP', note: '연봉협상에서 유리한 고지를 점했습니다.' },
  { min: 5, grade: 'A', title: '에이스 사원', note: '다음 주에도 선발로 출근하세요.' },
  { min: 4, grade: 'B', title: '주전 경쟁 중', note: '스윙은 좋았습니다. 보고서는 아쉽습니다.' },
  { min: 2, grade: 'C', title: '벤치 대기', note: '내일은 물을 챙겨오세요.' },
  { min: 0, grade: 'D', title: '2군 (정규직)', note: '그래도 야구는 계속됩니다.' },
];

/* 판정·속도 (숫자가 클수록 쉬움) */
const TUNE = {
  hitWindow: 0.16,      // 서류 타격 허용 오차(초)
  catchRange: 120,      // 캐치 허용 거리(px)
  clockPerfect: 0.15,   // 정시 퇴근: 이 안이면 성공
  clockOk: 0.35,
  homerunWindow: 0.2,   // 마지막 홈런 허용 오차(초)
};
