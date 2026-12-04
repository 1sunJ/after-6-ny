/* 화면: 로딩 / 타이틀 / 선발 선택 / 업무 지시 카드 / 결재 도장 / HUD / 피날레 / 성과 보고서 */

const LOGO = {
  sticker: 'assets/brand/logo-sticker.svg',
  blue: 'assets/brand/logo-blue.svg',
  white: 'assets/brand/logo-white.svg',
  charcoal: 'assets/brand/logo-charcoal.svg',
  gameday: 'assets/brand/gameday.png', // 포스터에서 오려낸 'game day!!' (브랜드 서체 Altotype)
};

function ruler(parent, from = 26, n = 30) {
  const r = el('div', 'ruler', parent);
  for (let i = 0; i < n; i++) el('span', '', r, glyphs(from + i));
  return r;
}
function band(parent, cls = '') {
  const b = el('div', `band ${cls}`, parent);
  'aftersix'.split('').forEach((c) => el('span', '', b, glyphs(c)));
  return b;
}

/* ---------------- 로딩 ---------------- */
async function Loading(list) {
  const s = scene('loading');
  const bar = el('div', 'load-bar', s);
  const fill = el('div', '', bar);
  el('div', 'load-label', s, UI.loading);
  await Promise.all([
    preload(list, (p) => { fill.style.width = `${p * 100}%`; }),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);
  s.remove();
}

/* ---------------- 타이틀 ---------------- */
async function Title() {
  const s = scene('title studio');
  el('div', 'lines', s);
  band(s, 'top');
  ruler(s);
  const logo = el('img', 'title-logo', s); logo.src = LOGO.sticker;
  const gd = el('img', 'title-sub', s); gd.src = LOGO.gameday; gd.alt = 'game day!!';
  el('div', 'title-slogan', s, BRAND.slogan);
  el('div', 'title-league', s, `${BRAND.league} — ${BRAND.sub}`);

  const dolls = PLAYERS.map((p, i) => new Doll(s, p.id, { h: 600, x: 1260 + i * 250, y: 1000 }));
  const press = el('div', 'press', s, `<kbd>SPACE</kbd> ${UI.start}`);
  el('div', 'title-credit', s, '2026 GRAPHIC DESIGN 2 · AI LAB');

  const off = onFrame((dt, t) => {
    dolls.forEach((d, i) => { d.rot = (Math.floor(t * 1.6 + i) % 2 ? -1.2 : 1.2); d.draw(); });
    press.style.opacity = Math.floor(t * 1.8) % 2 ? 0.55 : 1;
  });
  if (AUTO) await wait(600); else await waitPress();
  off();
  Sfx.press();
  return s;
}

/* ---------------- 선발 사원 선택 ---------------- */
async function Select(prev) {
  let s;
  await wipe(() => { prev && prev.remove(); s = scene('select studio'); });
  el('div', 'lines', s);
  el('div', 'sel-kicker', s, UI.selKicker);
  el('div', 'sel-title', s, UI.selTitle);

  let cur = 0;
  const cards = PLAYERS.map((p, i) => {
    const c = el('div', 'card', s);
    c.style.left = `${270 + i * 480}px`;
    c.dataset.nav = '1';
    el('div', 'card-en', c, p.en);
    el('div', 'card-role', c, p.roleEn);
    const stage = el('div', 'card-stage', c);
    const d = new Doll(stage, p.id, { h: 385, x: 201, y: 552 });
    const info = el('div', 'card-info', c);
    el('div', 'ci-row', info, `<i>${UI.posLabel}</i><span>${p.pos}</span>`);
    el('div', 'ci-row', info, `<i>${UI.skillLabel}</i><span>${p.skill}</span>`);
    el('div', 'card-quote', info, p.quote);
    c.addEventListener('pointerenter', () => { if (!(window.Editor && Editor.on)) set(i); });
    c.addEventListener('pointerdown', () => { set(i); Input.press('pointer'); });
    return { c, d };
  });
  function set(i) {
    if (i === cur && cards[i].c.classList.contains('sel')) return;
    cur = (i + cards.length) % cards.length;
    cards.forEach(({ c, d }, k) => {
      c.classList.toggle('sel', k === cur);
      d.pose(k === cur ? 'win' : 'idle'); d.draw();
    });
    Sfx.press();
  }
  set(0);
  el('div', 'press sel-press', s, `<kbd>←</kbd><kbd>→</kbd> ${UI.selMove} &nbsp; <kbd>SPACE</kbd> ${UI.selOk}`);
  const offNav = (() => { const h = (dir) => set(cur + dir); Input.navHandlers.push(h); return () => { Input.navHandlers = Input.navHandlers.filter((x) => x !== h); }; })();
  const pre = Q.get('char');
  if (pre && PLAYERS.some((p) => p.id === pre)) set(PLAYERS.findIndex((p) => p.id === pre));
  if (AUTO) await wait(700); else await waitPress();
  offNav();

  const chosen = cards[cur].c;
  const st = el('div', 'stamp ok small', chosen, `<b>${UI.starter[0]}</b><i>${UI.starter[1]}</i>`);
  Sfx.stamp();
  await tween(220, (k) => { st.style.transform = `translate(-50%,-50%) rotate(-12deg) scale(${lerp(2, 1, k)})`; st.style.opacity = k; }, ease.in);
  shake(10, 200);
  await wait(650);
  return { id: PLAYERS[cur].id, player: PLAYERS[cur], scene: s };
}

/* ---------------- HUD: 결재란 ---------------- */
const Hud = {
  root: null, boxes: [],
  create() {
    const h = this.root = el('div', 'hud', $stage);
    const l = el('div', 'hud-logo', h);
    const im = el('img', '', l); im.src = LOGO.blue;
    const ap = el('div', 'approval', h);
    el('div', 'ap-title', ap, `<span>${UI.approval}</span>`);
    this.boxes = TASKS.map((t) => {
      const c = el('div', 'ap-cell', ap);
      el('div', 'ap-head', c, t.time);
      return el('div', 'ap-box', c);
    });
  },
  mark(i, ok) {
    const b = this.boxes[i];
    if (!b) return;
    el('div', `mini-stamp ${ok ? 'ok' : 'ng'}`, b, ok ? UI.miniOk : UI.miniNg);
  },
  show(v) { this.root && this.root.classList.toggle('hidden', !v); },
};

/* ---------------- 업무 지시 카드 (게임 사이) ----------------
   카드가 왼쪽에서 들어와 화면을 덮고, 그 사이 build()로 다음 게임을 깔고, 오른쪽으로 빠진다 */
async function IntroCard(i, build) {
  const t = TASKS[i];
  const c = el('div', 'scene intro', $stage);
  el('div', 'intro-no', c, `${UI.workOrder} &nbsp;<b>No.${String(i + 1).padStart(2, '0')}</b> <span>/ ${String(TASKS.length).padStart(2, '0')}</span>`);
  const tm = el('div', 'intro-time', c, t.time);
  const r = el('div', 'intro-right', c);
  // 시각 숫자 폭이 업무마다 달라서(09:00이 13:00보다 넓다) 오른쪽 묶음을 시각 끝에 맞춰 붙인다
  const rLeft = tm.offsetLeft + tm.offsetWidth + 64;
  const rMax = W - rLeft - 90;
  r.style.left = `${rLeft}px`; r.style.width = `${rMax}px`;
  el('div', 'intro-title', r, t.title);
  const cmd = el('div', 'intro-cmd', r, t.cmd);
  // 명령 문구가 길면 화면 밖으로 나가지 않게 글자 크기를 줄인다
  for (let k = 0; k < 3 && cmd.offsetWidth > rMax; k++) {
    cmd.style.fontSize = `${parseFloat(getComputedStyle(cmd).fontSize) * rMax / cmd.offsetWidth}px`;
  }
  el('div', 'intro-en', r, t.en);
  el('div', 'intro-hint', c, t.id === 'meeting' ? t.hint : `<kbd>SPACE</kbd> ${t.hint}`);
  Sfx.wipe();
  await tween(320, (k) => { c.style.transform = `translateX(${(1 - k) * -100}%)`; }, ease.inOut);
  c.classList.add('in');
  Sfx.beep(false);
  const built = await build();
  await wait(1350);
  Sfx.whoosh();
  await tween(300, (k) => { c.style.transform = `translateX(${k * 100}%)`; }, ease.inOut);
  c.remove();
  return built;
}

/* ---------------- 결재 도장 ---------------- */
async function StampResult(i, ok, line) {
  const w = el('div', 'stamp-wrap', $stage);
  $stage.classList.add('stamping'); // 도장이 찍히는 동안 게임 화면의 자막·힌트를 숨긴다(결과 멘트와 겹치지 않게)
  const st = el('div', `stamp ${ok ? 'ok' : 'ng'}`, w, ok ? `<b>${UI.approved[0]}</b><i>${UI.approved[1]}</i>` : `<b>${UI.rejected[0]}</b><i>${UI.rejected[1]}</i>`);
  const cap = el('div', 'stamp-line', w, line);
  Audio_.duck(0.1, 900);
  await tween(200, (k) => {
    st.style.transform = `translate(-50%,-50%) rotate(-12deg) scale(${lerp(2.4, 1, k)})`;
    st.style.opacity = k;
  }, ease.in);
  Sfx.stamp(); shake(16, 260);
  ok ? Sfx.ok() : Sfx.ng();
  Hud.mark(i, ok);
  cap.classList.add('in');
  await wait(1250);
  w.classList.add('out');
  await wait(200);
  w.remove();
  $stage.classList.remove('stamping');
}

/* ---------------- 피날레: 18:00 ---------------- */
async function Finale(ctx, prevScene) {
  Hud.show(false);
  let s;
  Audio_.bgm(false);
  await wipe(() => { prevScene && prevScene.remove(); s = scene('finale-card'); });
  el('div', 'fin-big', s, `<span>${FINALE.big1}</span><span>${FINALE.big2}</span>`);
  el('div', 'fin-kr', s, FINALE.kr);
  const d = new Doll(s, ctx.char, { h: 860, x: 1660, y: 1060, pose: 'win' });
  Sfx.ding(); Sfx.cheer();
  Audio_.bgm(true, { bpm: 138, mode: 'groove' });
  await run((t) => { hop(d, t, 6, 22, 4); d.draw(); return t > 1.9; });

  // 빠른 컷: 출근 사진들이 야구로 바뀐다
  for (const cut of FINALE.cuts) {
    const c = scene('cut');
    const im = el('img', 'cut-img', c); im.src = photo(cut.photo);
    el('div', 'cut-cap', c, cut.text);
    flash('#fff', 160);
    Sfx.whoosh();
    s.remove(); s = c;
    await tween(560, (k) => { im.style.transform = `scale(${1.04 + k * 0.06})`; }, (x) => x);
  }

  // 마지막 타석
  let homer = false;
  const swings = [];
  for (let attempt = 0; attempt < 2 && !homer; attempt++) {
    const res = await Pitch(ctx, s, attempt);
    swings.push({ hit: res.hit, err: res.err });
    s = res.scene;
    homer = res.hit;
  }
  if (!homer) {
    await wait(300);
  }
  return { homer, swings, scene: s };
}

async function Pitch(ctx, prev, attempt) {
  const s = scene('pitch studio');
  prev && prev.remove();
  el('div', 'pitch-field', s);
  el('div', 'pitch-title', s, `<b>${FINALE.pitchTitle}</b><span>${FINALE.pitchEn}</span>`);
  const d = new Doll(s, ctx.char, { h: 860, x: 560, y: 1050 });
  const ring = el('div', 'ring', s);
  let RX = 1200, RY = 580;
  const RR = 170;
  ring.style.cssText = `left:${RX - RR}px;top:${RY - RR}px;width:${RR * 2}px;height:${RR * 2}px`;
  // 편집 모드로 링을 옮겼으면(translate) 공도 옮긴 링 가운데로 날아간다
  const [mx = 0, my = 0] = (getComputedStyle(ring).translate.match(/-?[\d.]+/g) || []).map(Number);
  RX += mx; RY += my;
  const ball = el('img', 'ball', s); ball.src = 'assets/props/ball.png';
  const call = el('div', 'pitch-call', s, attempt ? UI.again : 'PLAY BALL');
  const T0 = 1.0, FLY = 0.95;
  let pressed = -1, result = null, swingErr = null;
  const off = Input.on(() => {
    if (pressed >= 0) return;
    pressed = Clock.now();
    d.pose('swing'); d.draw(); Sfx.whoosh();
  });
  const start = Clock.now();
  await run((t) => {
    if (t > 0.6) call.style.opacity = Math.max(0, 1 - (t - 0.6) * 4);
    const k = clamp((t - T0) / FLY, 0, 1.4);
    const e = Math.pow(k, 2.2);
    const x = lerp(1520, RX, Math.min(e, 1.2)), y = lerp(430, RY, Math.min(e, 1.2)) + Math.sin(k * Math.PI) * -40;
    const sz = lerp(14, RR * 1.5, e);
    ball.style.transform = `translate(${x - sz / 2}px, ${y - sz / 2}px) rotate(${t * 900}deg)`;
    ball.style.width = `${sz}px`;
    ball.style.opacity = t > T0 - 0.15 ? 1 : 0;
    ring.classList.toggle('hot', k > 0.75 && k < 1.1);
    if (AUTO && pressed < 0 && t >= T0 + FLY) Input.press('auto');
    const tArr = start + (T0 + FLY) * 1000;
    if (pressed >= 0 && result == null) {
      swingErr = (pressed - tArr) / 1000;
      result = Math.abs(swingErr) <= TUNE.homerunWindow;
      return true;
    }
    if (pressed < 0 && t > T0 + FLY + 0.25) { result = false; return true; }
    return false;
  });
  off();
  if (result) {
    Sfx.bigCrack();
    flash('#fff', 300);
    const c = scene('cut');
    const im = el('img', 'cut-img', c); im.src = photo('19');
    s.remove();
    shake(34, 600);
    await tween(700, (k) => { im.style.transform = `scale(${1.15 - k * 0.1}) rotate(${(1 - k) * -2}deg)`; });
    const hr = scene('homerun');
    const bg = el('img', 'cut-img', hr); bg.src = photo('24');
    const b2 = el('img', 'hr-ball', hr); b2.src = 'assets/props/ball.png';
    const trail = el('div', 'hr-trail', hr);
    el('div', 'hr-text', hr, '<span>HOME</span><span>RUN</span>');
    el('div', 'hr-kr', hr, FINALE.homerun);
    c.remove();
    Sfx.cheer(); Sfx.ok();
    await tween(1900, (k) => {
      const x = lerp(1010, 1260, k), y = lerp(860, -120, ease.out(k));
      const sz = lerp(70, 26, k);
      b2.style.transform = `translate(${x - sz / 2}px, ${y - sz / 2}px)`;
      b2.style.width = `${sz}px`;
      trail.style.height = `${Math.min(520, Math.hypot(x - 1010, 860 - y))}px`;
      trail.style.width = `${sz * 0.6}px`;
      trail.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(250, 980) * 57.3}deg)`;
      bg.style.transform = `scale(${1 + k * 0.08})`;
    }, (x) => x);
    await wait(700);
    return { hit: true, err: swingErr, scene: hr };
  }
  d.pose('miss'); d.draw();
  Sfx.thud();
  const c = scene('cut strike');
  const im = el('img', 'cut-img', c); im.src = photo('18');
  el('div', 'strike-text', c, 'STRIKE');
  el('div', 'cut-cap', c, attempt ? UI.strikeout : FINALE.strike);
  s.remove();
  Sfx.ng();
  await tween(1100, (k) => { im.style.transform = `scale(${1.02 + k * 0.04})`; }, (x) => x);
  return { hit: false, err: swingErr, scene: c };
}

/* 보고서에 쓰는 플레이 기록. 게임이 남긴 q(0~1, 얼마나 잘했나)·note(한 줄 요약)·shots(서류 3장)를 쓰고,
   ?from=report 처럼 기록이 없으면 성공/실패만으로 채운다 */
function playLog(results, fin) {
  const fallback = {
    elevator: (ok) => (ok ? 'made the elevator' : 'missed the elevator'),
    papers: (ok) => (ok ? 'hit 3/3 proposals' : 'hit 0/3 proposals'),
    meeting: (ok) => (ok ? 'never blinked' : 'blinked in the meeting'),
    catch: (ok) => (ok ? 'caught the file' : 'dropped the file'),
    clock: (ok) => (ok ? 'clocked out on time' : 'missed 18:00'),
  };
  const games = results.map((r, i) => {
    const q = r.q != null ? r.q : (r.ok ? 0.8 : 0);
    const shots = r.shots || (r.id === 'papers' ? [0, 1, 2].map(() => ({ ok: r.ok, q })) : null);
    const note = r.note || (r.id === 'clock' && r.ok && r.err != null ? `clocked out ${fmtSec(r.err)}` : fallback[r.id](r.ok));
    return { id: r.id, task: TASKS[i], ok: r.ok, q, shots, note, err: r.err };
  });
  const swings = fin.swings || [];
  const n = swings.length;
  const hrNote = fin.homer ? `homered on ${n > 1 ? 'the second swing' : 'the first swing'}` : 'struck out';
  return { games, homer: fin.homer, swings, hrNote };
}

/* ---------------- 성과 보고서 ----------------
   Figma 'work activity analysis' 노트 시안을 화면 가득 쓴다.
   전부 실제 플레이 기록으로 채운다: 요약 문장, 게임별 성공/실패 막대, 수치 3개, 타구(업무) 분포도. 마지막에 인사고과 도장 */
async function Report(ctx, results, fin, prev) {
  let s;
  await wipe(() => { prev && prev.remove(); s = scene('report-scene studio'); });
  Audio_.bgm(true, { bpm: 112, mode: 'groove' });
  const log = playLog(results, fin);
  const homer = log.homer;
  const okN = results.filter((r) => r.ok).length;
  const score = okN + (homer ? 1 : 0);
  const g = GRADES.find((x) => score >= x.min);
  const clock = log.games.find((x) => x.id === 'clock');
  const err = clock && clock.err != null ? clock.err : null;
  // 타율: 서류 3장 + 마지막 타석 스윙 중 안타(친 서류, 홈런)
  const papers = log.games.find((x) => x.id === 'papers');
  const paperHits = papers && papers.shots ? papers.shots.filter((x) => x.ok).length : 0;
  const atBats = (papers && papers.shots ? papers.shots.length : 0) + Math.max(1, log.swings.length);
  const avg = (paperHits + (homer ? 1 : 0)) / atBats;
  const p = ctx.player;
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const date = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;

  el('div', 'lines', s);

  /* --- 업무 분석 노트 --- */
  const nb = el('div', 'nb', s);
  const coil = el('div', 'nb-coil', nb);
  for (let i = 0; i < 18; i++) el('i', '', coil);
  ['tl', 'tr', 'br', 'bl'].forEach((k) => el('div', `nb-tab ${k}`, nb));
  el('div', 'nb-frame', nb);
  el('div', 'nb-side', nb, `<span>AFTER 6</span><span>${BRAND.season}</span>`);
  el('div', 'nb-page', nb, '06');
  const stamp = el('div', `nb-stamp g${g.grade}`, nb, gradeStampSVG(g.grade));

  el('div', 'nb-title', nb, 'work activity analysis');
  const notes = [...log.games.map((x) => x.note), log.hrNote];
  const sentence = `${notes.slice(0, -1).join(', ')} and ${notes[notes.length - 1]}.`;
  el('div', 'nb-desc', nb,
    `<b>${p.en.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</b> · ${date}<br>${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}`);

  const bar = el('div', 'nb-bar', nb);
  el('div', 'nb-label', bar, 'DAILY TARGET ACHIEVEMENT');
  const pill = el('div', 'nb-pill', bar);
  const segs = [...log.games.map((x) => ({ ok: x.ok, t: x.task.short })), { ok: homer, t: 'home run', hr: true }];
  segs.forEach((x, i) => {
    const sg = el('div', `nb-seg ${x.ok ? (x.hr ? 'hr' : 'ok') : 'ng'} s${i}`, pill, `<span>${x.t}</span>`);
    sg.style.transitionDelay = `${0.25 + i * 0.09}s`;
  });
  el('div', 'nb-legend', bar, '<span class="k ok"></span>APPROVED<span class="k ng"></span>REJECTED<span class="k hr"></span>HOME RUN');

  const gr = el('div', `nb-grade ${score >= 4 ? '' : 'bad'}`, nb);
  el('div', 'nb-label', gr, `PERFORMANCE GRADE · <b>${g.grade}</b>`);
  el('div', 'nb-grade-title', gr, g.title);
  el('div', 'nb-grade-note', gr, g.note);

  const stats = el('div', 'nb-stats', nb);
  const defs = [
    { c: 'green', rings: okN, label: 'tasks approved', to: okN, fmt: (v) => `${Math.round(v)}/${TASKS.length}` },
    { c: 'orange', rings: paperHits + (homer ? 1 : 0), label: 'batting avg.', to: avg, fmt: (v) => v.toFixed(3).replace(/^0/, '') },
    { c: 'blue', rings: 1, label: 'clock-out error', to: err, fmt: (v) => (v == null ? '—' : fmtSec(v)) },
  ];
  const vals = defs.map((d) => {
    const b = el('div', `nb-stat ${d.c}`, stats);
    const rg = el('div', 'nb-rings', b);
    for (let i = 0; i < Math.max(1, d.rings); i++) el('i', d.rings ? '' : 'empty', rg);
    el('div', 'nb-pin', b);
    const v = el('div', 'nb-v', b, d.fmt(d.to == null ? null : 0));
    el('div', 'nb-l', b, d.label);
    return v;
  });

  el('div', 'nb-fan', nb, fanSVG(log));

  const press = el('div', 'press report-press', s, `<kbd>SPACE</kbd> ${UI.restart}`);
  press.style.opacity = 0;

  /* --- 등장 --- */
  Sfx.whoosh();
  await tween(560, (k) => {
    const e = ease.out(k);
    nb.style.transform = `translate(0, ${(1 - e) * 140}px) rotate(${(1 - e) * 2.5}deg)`;
    nb.style.opacity = Math.min(1, k * 2);
  }, (x) => x);
  nb.classList.add('go');
  segs.forEach((_, i) => setTimeout(() => Sfx.tick(), 250 + i * 90));
  await tween(900, (k) => {
    const e = ease.out(k);
    vals.forEach((v, i) => { if (defs[i].to != null) v.textContent = defs[i].fmt(defs[i].to * e); });
  }, (x) => x);
  await wait(150);
  stamp.classList.add('in'); Sfx.stamp(); shake(16, 260);
  setTimeout(() => (score >= 4 ? Sfx.ok() : Sfx.ng()), 120);
  gr.classList.add('in');
  await wait(600);
  press.style.opacity = 1;
  const off = onFrame((dt, t) => { press.style.opacity = Math.floor(t * 1.8) % 2 ? 0.5 : 1; });
  if (!AUTO) await waitPress(); else await wait(4000);
  off();
  return s;
}

/* 인사고과 도장: 둘레 문구 + 가운데 등급 글자 */
function gradeStampSVG(grade) {
  const ring = 'PERFORMANCE REVIEW · AFTER 6 · 2026 SEASON · ';
  return `<svg viewBox="-130 -130 260 260" width="260" height="260">
    <defs><path id="gsRing" d="M 0 0 m -86 0 a 86 86 0 1 1 172 0 a 86 86 0 1 1 -172 0"/></defs>
    <circle r="118" fill="rgba(255,255,255,.9)"/>
    <circle r="114" fill="none" stroke="currentColor" stroke-width="10"/>
    <circle r="100" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <circle r="70" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <text font-family="Outfit" font-weight="580" font-size="17" letter-spacing="3.2" fill="currentColor"><textPath href="#gsRing">${ring}</textPath></text>
    <text y="40" text-anchor="middle" font-family="Outfit" font-weight="640" font-size="118" fill="currentColor">${grade}</text>
  </svg>`;
}

/* 타구 분포도 (Figma 'work activity analysis' 시안 모양) = 실제 플레이 기록.
   플레이 하나가 작은 점 무리 하나다. 하루 순서대로 왼쪽→오른쪽(엘리베이터, 서류 3장, 회의, 결재, 퇴근).
   잘할수록 멀리 날아간다. 성공 = 초록(외야), 실패 = 오렌지(내야), 마지막 타석 = 파랑(홈런이면 담장 밖, 삼진이면 홈 근처) */
function fanSVG(log) {
  const W = 600, H = 640, cx = 300, cy = 560, R = 430, BAND = 52;
  const rad = (d) => d * Math.PI / 180;
  const P = (deg, r, ox = cx, oy = cy) => [ox + Math.cos(rad(deg)) * r, oy + Math.sin(rad(deg)) * r];
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed % 10000) / 10000; };

  // 바깥 부채꼴과, 같은 두께(BAND)로 안쪽으로 들어간 어두운 영역
  const outer = (() => { const [x0, y0] = P(-135, R), [x1, y1] = P(-45, R); return `M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1} Z`; })();
  const apexY = cy - BAND * Math.SQRT2;
  const RI = R - BAND;
  // 안쪽 왼쪽 변(꼭짓점에서 -135도)과 반지름 RI 원(중심 = 홈)의 교점
  const ux = Math.cos(rad(-135)), uy = Math.sin(rad(-135));
  const ay = apexY - cy; // 홈 기준 꼭짓점 y
  const b = 2 * (uy * ay), c = ay * ay - RI * RI;
  const t = (-b + Math.sqrt(b * b - 4 * c)) / 2;
  const lx = cx + ux * t, ly = apexY + uy * t, rx = cx - ux * t;
  const inner = `M ${cx} ${apexY} L ${lx} ${ly} A ${RI} ${RI} 0 0 1 ${rx} ${ly} Z`;

  // 플레이 → 점 무리
  const plays = [];
  log.games.forEach((x) => {
    if (x.shots) x.shots.forEach((sh) => plays.push({ ok: sh.ok, q: sh.q }));
    else plays.push({ ok: x.ok, q: x.q });
  });
  const A0 = -128, A1 = -52;
  const dots = [];
  plays.forEach((pl, i) => {
    const a = A0 + (A1 - A0) * (i / (plays.length - 1));
    const r = pl.ok ? R * (0.38 + 0.5 * pl.q) : R * (0.16 + 0.2 * rnd());
    for (let k = 0; k < 4; k++) {
      const rr = pl.ok ? r + (rnd() - 0.5) * R * 0.42 : r + (rnd() - 0.5) * R * 0.16;
      dots.push({ p: P(a + (rnd() - 0.5) * 14, clamp(rr, R * 0.12, R * 1.03)), c: pl.ok ? '#5CFF68' : '#FF915A' });
    }
  });
  // 마지막 타석
  const nSw = Math.max(1, log.swings.length);
  for (let k = 0; k < 2 + nSw * 2; k++) {
    const p = log.homer
      ? (k < 2 ? P(-78 + (rnd() - 0.5) * 24, R * (1.04 + rnd() * 0.06)) : P(-90 + (rnd() - 0.5) * 60, R * (0.3 + rnd() * 0.6)))
      : P(-90 + (rnd() - 0.5) * 40, R * (0.14 + rnd() * 0.2));
    dots.push({ p, c: '#1E8BFF' });
  }
  for (let i = dots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [dots[i], dots[j]] = [dots[j], dots[i]]; }

  const cols = [-0.6, -0.3, 0.3, 0.6].map((f) => `<line x1="${cx + f * RI * 0.62}" y1="${cy - R}" x2="${cx + f * RI * 0.62}" y2="${cy}" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>`).join('');
  const foul = (deg) => { const [x, y] = P(deg, R * 0.97); return `<line x1="${cx}" y1="${cy - 6}" x2="${x}" y2="${y}" stroke="#fff" stroke-opacity=".9" stroke-width="2"/>`; };
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <radialGradient id="fanIn" cx="${cx}" cy="${cy}" r="${R}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#6CC6FF"/><stop offset=".3" stop-color="#3F7798"/><stop offset=".62" stop-color="#303D46"/><stop offset="1" stop-color="#2A3238"/>
    </radialGradient>
    <clipPath id="fanClip"><path d="${inner}"/></clipPath>
  </defs>
  <path d="${outer}" fill="#22A3F5"/>
  <path d="${inner}" fill="url(#fanIn)"/>
  <g clip-path="url(#fanClip)">${cols}</g>
  ${foul(-123)}${foul(-57)}<line x1="${cx}" y1="${cy - 6}" x2="${cx}" y2="${cy - R}" stroke="#fff" stroke-opacity=".9" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="56" fill="#22A3F5"/>
  <rect x="${cx - 20}" y="${cy - 20}" width="40" height="40" transform="rotate(45 ${cx} ${cy})" fill="#3C6E8E" opacity=".7"/>
  ${dots.map((d, i) => `<circle cx="${d.p[0].toFixed(1)}" cy="${d.p[1].toFixed(1)}" r="7.5" fill="${d.c}" class="fan-dot" style="animation-delay:${(0.35 + i * 0.02).toFixed(2)}s"/>`).join('')}
</svg>`;
}
