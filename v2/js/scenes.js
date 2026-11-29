/* 화면: 로딩 / 타이틀 / 선발 선택 / 업무 지시 카드 / 결재 도장 / HUD / 피날레 / 성과 보고서 */

const LOGO = {
  sticker: 'assets/brand/logo-sticker.png',
  blue: 'assets/brand/logo-blue.png',
  white: 'assets/brand/logo-white.png',
  charcoal: 'assets/brand/logo-charcoal.png',
};

function ruler(parent, from = 26, n = 30) {
  const r = el('div', 'ruler', parent);
  for (let i = 0; i < n; i++) el('span', '', r, String(from + i));
  return r;
}
function band(parent, cls = '') {
  const b = el('div', `band ${cls}`, parent);
  'aftersix'.split('').forEach((c) => el('span', '', b, c));
  return b;
}

/* ---------------- 로딩 ---------------- */
async function Loading(list) {
  const s = scene('loading');
  const bar = el('div', 'load-bar', s);
  const fill = el('div', '', bar);
  el('div', 'load-label', s, 'LOADING — 출근 준비 중');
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
  el('div', 'title-sub', s, '<b>game day!!</b>');
  el('div', 'title-slogan', s, BRAND.slogan);
  el('div', 'title-slogan-en', s, BRAND.sloganEn);
  el('div', 'title-league', s, `${BRAND.league} — 퇴근까지 60초`);

  const dolls = PLAYERS.map((p, i) => new Doll(s, p.id, { h: 600, x: 1260 + i * 250, y: 1000 }));
  const press = el('div', 'press', s, '<kbd>SPACE</kbd> 출근하기');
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
  el('div', 'sel-kicker', s, 'STARTING LINEUP');
  el('div', 'sel-title', s, '오늘의 선발 사원을 고르세요');

  let cur = 0;
  const cards = PLAYERS.map((p, i) => {
    const c = el('div', 'card', s);
    c.style.left = `${270 + i * 480}px`;
    c.dataset.nav = '1';
    el('div', 'card-no', c, p.no);
    el('div', 'card-en', c, p.en);
    el('div', 'card-role', c, p.role);
    const stage = el('div', 'card-stage', c);
    const d = new Doll(stage, p.id, { h: 350, x: 201, y: 562 });
    const info = el('div', 'card-info', c);
    el('div', '', info, `<i>포지션</i>${p.pos}`);
    el('div', '', info, `<i>특기</i>${p.skill}`);
    el('div', 'card-quote', c, p.quote);
    c.addEventListener('pointerenter', () => set(i));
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
  el('div', 'press sel-press', s, '<kbd>←</kbd><kbd>→</kbd> 선택 &nbsp; <kbd>SPACE</kbd> 선발 확정');
  const offNav = (() => { const h = (dir) => set(cur + dir); Input.navHandlers.push(h); return () => { Input.navHandlers = Input.navHandlers.filter((x) => x !== h); }; })();
  const pre = Q.get('char');
  if (pre && PLAYERS.some((p) => p.id === pre)) set(PLAYERS.findIndex((p) => p.id === pre));
  if (AUTO) await wait(700); else await waitPress();
  offNav();

  const chosen = cards[cur].c;
  const st = el('div', 'stamp ok small', chosen, '<b>선발</b><i>CONFIRMED</i>');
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
    el('span', '', l, BRAND.league);
    const ap = el('div', 'approval', h);
    el('div', 'ap-title', ap, '결<br>재');
    this.boxes = TASKS.map((t) => {
      const c = el('div', 'ap-cell', ap);
      el('div', 'ap-head', c, t.time);
      return el('div', 'ap-box', c);
    });
  },
  mark(i, ok) {
    const b = this.boxes[i];
    if (!b) return;
    el('div', `mini-stamp ${ok ? 'ok' : 'ng'}`, b, ok ? '승인' : '반려');
  },
  show(v) { this.root && this.root.classList.toggle('hidden', !v); },
};

/* ---------------- 업무 지시 카드 (게임 사이) ----------------
   카드가 왼쪽에서 들어와 화면을 덮고, 그 사이 build()로 다음 게임을 깔고, 오른쪽으로 빠진다 */
async function IntroCard(i, build) {
  const t = TASKS[i];
  const c = el('div', 'scene intro', $stage);
  ruler(c, 26 + i * 6);
  el('div', 'intro-no', c, `업무 지시서 &nbsp;<b>No.${String(i + 1).padStart(2, '0')}</b> <span>/ ${String(TASKS.length).padStart(2, '0')}</span>`);
  el('div', 'intro-time', c, t.time);
  const r = el('div', 'intro-right', c);
  el('div', 'intro-title', r, t.title);
  el('div', 'intro-cmd', r, t.cmd);
  el('div', 'intro-en', r, t.en);
  el('div', 'intro-hint', c, `<kbd>SPACE</kbd> ${t.hint}`);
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
  const st = el('div', `stamp ${ok ? 'ok' : 'ng'}`, w, ok ? '<b>승인</b><i>APPROVED</i>' : '<b>반려</b><i>REJECTED</i>');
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
}

/* ---------------- 피날레: 18:00 ---------------- */
async function Finale(ctx, prevScene) {
  Hud.show(false);
  let s;
  Audio_.bgm(false);
  await wipe(() => { prevScene && prevScene.remove(); s = scene('finale-card'); });
  ruler(s, 60);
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
  for (let attempt = 0; attempt < 2 && !homer; attempt++) {
    const res = await Pitch(ctx, s, attempt);
    s = res.scene;
    homer = res.hit;
  }
  if (!homer) {
    await wait(300);
  }
  return { homer, scene: s };
}

async function Pitch(ctx, prev, attempt) {
  const s = scene('pitch studio');
  prev && prev.remove();
  el('div', 'pitch-field', s);
  el('div', 'pitch-title', s, `<b>${FINALE.pitchTitle}</b><span>${FINALE.pitchEn}</span>`);
  const d = new Doll(s, ctx.char, { h: 860, x: 560, y: 1050 });
  const ring = el('div', 'ring', s);
  const RX = 1200, RY = 580, RR = 170;
  ring.style.cssText = `left:${RX - RR}px;top:${RY - RR}px;width:${RR * 2}px;height:${RR * 2}px`;
  const ball = el('img', 'ball', s); ball.src = 'assets/props/ball.png';
  const call = el('div', 'pitch-call', s, attempt ? '한 번 더.' : 'PLAY BALL');
  const T0 = 1.0, FLY = 0.95;
  let pressed = -1, result = null;
  const off = Input.on(() => {
    if (pressed >= 0) return;
    pressed = performance.now();
    d.pose('swing'); d.draw(); Sfx.whoosh();
  });
  const start = performance.now();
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
      result = Math.abs(pressed - tArr) / 1000 <= TUNE.homerunWindow;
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
    return { hit: true, scene: hr };
  }
  d.pose('miss'); d.draw();
  Sfx.thud();
  const c = scene('cut strike');
  const im = el('img', 'cut-img', c); im.src = photo('18');
  el('div', 'strike-text', c, 'STRIKE');
  el('div', 'cut-cap', c, attempt ? '삼진. 그래도 야구는 계속된다.' : FINALE.strike);
  s.remove();
  Sfx.ng();
  await tween(1100, (k) => { im.style.transform = `scale(${1.02 + k * 0.04})`; }, (x) => x);
  return { hit: false, scene: c };
}

/* ---------------- 성과 보고서 ---------------- */
async function Report(ctx, results, homer, prev) {
  let s;
  await wipe(() => { prev && prev.remove(); s = scene('report-scene studio'); });
  Audio_.bgm(true, { bpm: 112, mode: 'groove' });
  const okN = results.filter((r) => r.ok).length;
  const score = okN + (homer ? 1 : 0);
  const g = GRADES.find((x) => score >= x.min);
  const clock = results.find((r) => r.id === 'clock');
  const errTxt = clock && clock.err != null ? `${clock.err >= 0 ? '+' : '−'}${Math.abs(clock.err).toFixed(2)}s` : '—';
  const avg = (okN / TASKS.length).toFixed(3).replace(/^0/, '');
  const p = ctx.player;
  const today = new Date();
  const date = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;

  const paper = el('div', 'report', s);
  el('div', 'rings', paper);
  const head = el('div', 'rp-head', paper);
  el('div', 'rp-title', head, 'work activity analysis');
  el('div', 'rp-kr', head, `업무 성과 보고서 — ${p.role} · No.${p.no}`);
  el('div', 'rp-desc', head, `${date} 09:00–18:00 일과 및 퇴근 후 타석 기록. 본 보고서는 인사고과와 타순 결정에 동시에 반영됩니다.`);

  // 진행 바
  const bar = el('div', 'rp-bar', paper);
  el('div', 'rp-bar-label', bar, 'DAILY TASK ACHIEVEMENT');
  const segs = el('div', 'rp-segs', bar);
  results.forEach((r, i) => el('div', `seg ${r.ok ? 'ok' : 'ng'}`, segs, TASKS[i].time));
  el('div', `seg hr ${homer ? 'ok' : 'ng'}`, segs, '18:00+');

  // 숫자 3개
  const stats = el('div', 'rp-stats', paper);
  [[`${okN}/${TASKS.length}`, 'tasks approved', '처리 업무'], [avg, 'batting avg.', '업무 타율'], [errTxt, 'clock-out error', '퇴근 오차']].forEach(([v, en, kr], i) => {
    const b = el('div', `stat c${i}`, stats);
    el('div', 'stat-dot', b);
    el('div', 'stat-v', b, v);
    el('div', 'stat-l', b, `${en}<br><i>${kr}</i>`);
  });

  // 타구 분포도 = 업무 분포도
  const fan = el('div', 'rp-fan', paper);
  fan.innerHTML = fanSVG(results, homer);

  // 등급 도장
  const gr = el('div', 'rp-grade', paper);
  el('div', 'rp-grade-label', gr, '인사고과');
  const gs = el('div', `grade-stamp g${g.grade}`, gr, g.grade);
  el('div', 'rp-grade-title', gr, g.title);
  el('div', 'rp-grade-note', gr, g.note);

  el('div', 'rp-foot', paper, `<span>${BRAND.slogan}</span><img src="${LOGO.charcoal}" alt="after 6">`);
  const press = el('div', 'press report-press', s, '<kbd>SPACE</kbd> 다시 출근하기');

  await tween(520, (k) => { paper.style.transform = `translate(-50%, ${(1 - k) * 120}px) rotate(${(1 - k) * 3 - 0.6}deg)`; paper.style.opacity = k; });
  await wait(450);
  gs.classList.add('in'); Sfx.stamp(); shake(14, 240);
  await wait(500);
  const off = onFrame((dt, t) => { press.style.opacity = Math.floor(t * 1.8) % 2 ? 0.5 : 1; });
  if (!AUTO) await waitPress(); else await wait(4000);
  off();
  return s;
}

function fanSVG(results, homer) {
  // 부채꼴 필드 위에 업무 결과를 점으로 찍는다
  const cx = 300, cy = 450, R = 380;
  const pts = results.map((r, i) => {
    const a = (-124 + i * 17) * Math.PI / 180;
    const rr = r.ok ? R * (0.5 + (i % 2) * 0.2) : R * (0.26 + (i % 2) * 0.1);
    return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, ok: r.ok, label: TASKS[i].time, left: i < 2 };
  });
  const hrA = -90 * Math.PI / 180;
  const hr = { x: cx + Math.cos(hrA) * (homer ? R * 1.02 : R * 0.12), y: cy + Math.sin(hrA) * (homer ? R * 1.02 : R * 0.12) };
  const arc = (r) => `M ${cx + Math.cos(-3 * Math.PI / 4) * r} ${cy + Math.sin(-3 * Math.PI / 4) * r} A ${r} ${r} 0 0 1 ${cx + Math.cos(-Math.PI / 4) * r} ${cy + Math.sin(-Math.PI / 4) * r}`;
  let svg = `<svg viewBox="0 0 600 520" width="600" height="520">
  <defs><radialGradient id="fg" cx="50%" cy="100%" r="90%"><stop offset="0" stop-color="#0b2c55"/><stop offset=".55" stop-color="#1d5fc4"/><stop offset="1" stop-color="#6CBDFF"/></radialGradient></defs>
  <path d="M ${cx} ${cy} L ${cx + Math.cos(-3 * Math.PI / 4) * R} ${cy + Math.sin(-3 * Math.PI / 4) * R} A ${R} ${R} 0 0 1 ${cx + Math.cos(-Math.PI / 4) * R} ${cy + Math.sin(-Math.PI / 4) * R} Z" fill="url(#fg)"/>
  <path d="M ${cx} ${cy} L ${cx + Math.cos(-3 * Math.PI / 4) * R * 1.08} ${cy + Math.sin(-3 * Math.PI / 4) * R * 1.08} A ${R * 1.08} ${R * 1.08} 0 0 1 ${cx + Math.cos(-Math.PI / 4) * R * 1.08} ${cy + Math.sin(-Math.PI / 4) * R * 1.08} Z" fill="none" stroke="#6CBDFF" stroke-width="14" opacity=".9"/>
  ${[0.35, 0.6, 0.85].map((r) => `<path d="${arc(R * r)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`).join('')}
  <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R}" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
  <rect x="${cx - 70}" y="${cy - 70}" width="99" height="99" transform="rotate(45 ${cx} ${cy})" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="30" fill="#6CBDFF"/>`;
  pts.forEach((p) => {
    svg += `<circle cx="${p.x}" cy="${p.y}" r="13" fill="${p.ok ? '#5CFF68' : '#FF915A'}" stroke="#0b2c55" stroke-width="3"/>
    <text x="${p.left ? p.x - 18 : p.x + 18}" y="${p.y + 6}" text-anchor="${p.left ? 'end' : 'start'}" font-family="Outfit" font-size="18" font-weight="700" fill="#fff" stroke="#0b2c55" stroke-width="5" paint-order="stroke">${p.label}</text>`;
  });
  svg += `<circle cx="${hr.x}" cy="${hr.y}" r="${homer ? 19 : 12}" fill="${homer ? '#fff' : '#FF915A'}" stroke="${homer ? '#5CFF68' : '#0b2c55'}" stroke-width="5"/>
  <text x="${hr.x + 26}" y="${hr.y + 7}" font-family="Outfit" font-size="20" font-weight="800" fill="${homer ? '#0065F7' : '#fff'}">${homer ? 'HR' : 'K'}</text>`;
  return svg + '</svg>';
}
