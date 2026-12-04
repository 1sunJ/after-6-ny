/* 전체 흐름: 타이틀 → 선발 선택 → 업무 5개 → 18:00 피날레 → 성과 보고서
   테스트용 주소 옵션
     ?auto=1            자동 플레이(전부 성공)
     ?char=chajang      캐릭터 고정
     ?from=3            3번째 업무부터 (1~5), ?from=finale, ?from=report
     &ok=10100&hr=0     (from=report일 때) 업무별 성공/실패, 홈런 여부
*/

const ASSETS = [
  ...PLAYERS.flatMap((p) => ['idle', 'swing', 'miss', 'special', 'win', 'lose'].map((k) => charSrc(p.id, k))),
  ...['13', '14', '15', '16', '18', '19', '24'].map(photo),
  'assets/props/ball.png',
  LOGO.sticker, LOGO.blue, LOGO.white, LOGO.charcoal, LOGO.gameday,
];

async function main() {
  await Loading(ASSETS);
  for (;;) await playOnce();
}

async function playOnce() {
  const from = Q.get('from');
  let ctx, prev;
  if (from) {
    const p = PLAYERS.find((x) => x.id === Q.get('char')) || PLAYERS[0];
    ctx = { char: p.id, player: p };
  } else {
    const t = await Title();
    const sel = await Select(t);
    ctx = { char: sel.id, player: sel.player };
    prev = sel.scene;
  }

  const results = [];
  let startI = 0;
  if (from === 'finale' || from === 'report') startI = TASKS.length;
  else if (from) startI = clamp(parseInt(from, 10) - 1, 0, TASKS.length - 1);
  const mask = Q.get('ok'); // 예: ?from=report&ok=10100&hr=0 (보고서 화면 확인용)
  for (let i = 0; i < startI; i++) results.push({ id: TASKS[i].id, ok: mask ? mask[i] === '1' : true, err: TASKS[i].id === 'clock' ? (mask && mask[i] !== '1' ? -0.62 : 0.04) : null });

  Hud.create();
  Hud.show(true);
  results.forEach((r, i) => Hud.mark(i, r.ok));
  Audio_.bgm(true, { bpm: 124, mode: 'groove' });

  for (let i = startI; i < TASKS.length; i++) {
    const g = await IntroCard(i, () => {
      if (prev) prev.remove();
      return GAMES[TASKS[i].id](ctx);
    });
    prev = g.scene;
    const r = await g.play();
    r.id = TASKS[i].id;
    results.push(r);
    await StampResult(i, r.ok, r.line);
    Audio_.bgm(true, { bpm: 124 + (i + 1) * 3 });
  }

  // ?from=report 로 바로 열 때 쓰는 가짜 마지막 타석 기록
  let fin = Q.get('hr') !== '0' ? { homer: true, swings: [{ hit: true, err: 0.04 }] } : { homer: false, swings: [{ hit: false, err: 0.31 }, { hit: false, err: null }] };
  let last = prev;
  if (from !== 'report') {
    const f = await Finale(ctx, prev);
    fin = f; last = f.scene;
  }
  Hud.root.remove();
  const rep = await Report(ctx, results, fin, last);
  Audio_.bgm(false);
  await wipe(() => { rep.remove(); });
  if (from) location.href = location.pathname;
}

main();
