// ─────────────────────────────────────────────────────────────
//  화면: 로딩 → 타이틀 → 선수 선택 → 경기 → 업무 성적표
//  톤: 화이트 스튜디오 · 오피스 · 블루 타이포 · 네온 그린 포인트
// ─────────────────────────────────────────────────────────────

const fmtClock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const fmtNum = (n) => n.toLocaleString('en-US');

function getBest() { try { return +localStorage.getItem('after6-best') || 0; } catch (e) { return 0; } }
function setBest(v) { try { localStorage.setItem('after6-best', String(v)); } catch (e) {} }

function greenBand(g, y, h) { g.fillStyle = BRAND.green; g.fillRect(0, y, W, h); }

// 음소거 버튼
function drawMute(g, x, y) {
  g.save();
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill();
  g.strokeStyle = BRAND.line; g.lineWidth = 2; g.stroke();
  g.fillStyle = BRAND.ink; g.strokeStyle = BRAND.ink; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 12, y - 5); g.lineTo(x - 6, y - 5); g.lineTo(x + 2, y - 12); g.lineTo(x + 2, y + 12); g.lineTo(x - 6, y + 5); g.lineTo(x - 12, y + 5); g.closePath(); g.fill();
  if (Sound.muted) { g.beginPath(); g.moveTo(x + 7, y - 6); g.lineTo(x + 15, y + 6); g.moveTo(x + 15, y - 6); g.lineTo(x + 7, y + 6); g.stroke(); }
  else { g.beginPath(); g.arc(x + 4, y, 8, -0.8, 0.8); g.stroke(); }
  g.restore();
  return { x: x - 30, y: y - 30, w: 60, h: 60 };
}

function wrapLines(g, str, maxW, o) {
  g.save(); setFont(g, o);
  // 일본어 금칙 처리: 구두점·닫는 괄호는 줄 머리에 오지 않게
  const noHead = '。、!！?？…」』)）ーっゃゅょッャュョ';
  const lines = []; let cur = '';
  for (const ch of str) {
    if (g.measureText(cur + ch).width > maxW && cur && !noHead.includes(ch)) { lines.push(cur); cur = ch; } else cur += ch;
  }
  if (cur) lines.push(cur);
  g.restore();
  return lines;
}
function wrapText(g, str, x, y, maxW, lh, o, maxLines = 2) {
  wrapLines(g, str, maxW, o).slice(0, maxLines).forEach((l, i) => text(g, l, x, y + i * lh, { ...o, align: o.align || 'left' }));
}

// 스토리보드 이미지 슬라이드 (장면 전환 / 인서트 컷 공통)
function drawSlide(g, s, time) {
  const p = s.t;
  const fadeIn = clamp(p / 0.12, 0, 1);
  const fadeOut = s.life < 90 ? clamp((s.life - p) / 0.15, 0, 1) : 1;
  const a = Math.min(fadeIn, fadeOut);
  g.save(); g.globalAlpha = a;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  greenBand(g, 0, 28); greenBand(g, H - 28, 28);
  // 이미지 밴드 (천천히 줌)
  const iy = 420, ih = 405;
  const zoom = 1 + Math.min(p, 3) * 0.03;
  g.save(); g.beginPath(); g.rect(0, iy, W, ih); g.clip();
  drawCover(g, Assets.scenes[s.img], 0, iy, W, ih, zoom);
  g.restore();
  g.restore();
  if (s.head) text(g, s.head, W / 2, iy - 110, { size: s.headSize || 104, font: FONT.en, weight: 800, color: BRAND.blue, alpha: a, maxW: 660, letter: -1 });
  if (s.kicker) text(g, s.kicker, W / 2, iy - 210, { size: 24, font: FONT.jp, weight: 700, color: BRAND.grey, alpha: a, letter: 6 });
  if (s.jp) highlight(g, s.jp, W / 2, iy + ih + 90, { size: s.jpSize || 56, weight: 900, alpha: a, maxW: 660 });
  if (s.en) text(g, s.en, W / 2, iy + ih + 180, { size: 28, font: FONT.en, weight: 600, color: BRAND.ink, alpha: a, letter: 3, maxW: 640 });
  if (s.quote) text(g, s.quote, W / 2, iy + ih + 250, { size: 30, weight: 500, color: BRAND.charcoal, alpha: a, maxW: 640 });
  if (!s.hint) text(g, 'AFTER 6 ・ BASEBALL IS SERIOUS BUSINESS', W / 2, H - 80, { size: 18, font: FONT.en, weight: 600, color: BRAND.grey, alpha: a, letter: 3 });
  if (s.hint && p > 1) text(g, s.hint, W / 2, H - 90, { size: 26, font: FONT.jp, weight: 700, color: BRAND.blue, alpha: a * (Math.sin(time * 5) > -0.3 ? 1 : 0.35), letter: 2 });
}

// ═════════════════════════════════════════════
class LoadingScene {
  constructor() { this.p = 0; this.time = 0; }
  update(dt) { this.time += dt; }
  draw(g) {
    studio(g);
    greenBand(g, 0, 14);
    drawClock(g, W / 2, H / 2 - 120, 110, 9 * 60 + this.time * 240);
    text(g, 'LOADING', W / 2, H / 2 + 60, { size: 34, font: FONT.en, weight: 700, color: BRAND.blue, letter: 8 });
    text(g, '出勤中…', W / 2, H / 2 + 110, { size: 28, weight: 500, color: BRAND.charcoal });
    g.fillStyle = BRAND.line; g.fillRect(160, H / 2 + 160, 400, 6);
    g.fillStyle = BRAND.blue; g.fillRect(160, H / 2 + 160, 400 * this.p, 6);
  }
}

// ═════════════════════════════════════════════
class TitleScene {
  constructor() { this.time = 0; this.best = getBest(); Sound.startBgm('title'); }
  update(dt) { this.time += dt; }
  draw(g) {
    const t = this.time;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    studio(g, 0, 405, W, H - 405, 0.5);

    // 키비주얼
    drawCover(g, Assets.scenes.keyvisual, 0, 0, W, 405);

    // 타이포
    text(g, '野球は、本気の仕事だ。', 44, 506, { size: 36, weight: 700, color: BRAND.blue, align: 'left' });
    text(g, 'BASEBALL IS', 40, 592, { size: 96, font: FONT.en, weight: 800, color: BRAND.blue, align: 'left', letter: -2 });
    text(g, 'SERIOUS', 40, 684, { size: 96, font: FONT.en, weight: 800, color: BRAND.blue, align: 'left', letter: -2 });
    text(g, 'BUSINESS.', 40, 776, { size: 96, font: FONT.en, weight: 800, color: BRAND.blue, align: 'left', letter: -2 });
    drawClock(g, 620, 714, 62, 18 * 60);
    highlight(g, '18時以降に会いましょう。', 40, 856, { size: 30, weight: 700, align: 'left' });

    // 선수 3인
    const bob = (k) => Math.sin(t * 2.4 + k) * 2;
    for (const [id, x] of [['chajang', 170], ['bujang', 360], ['sinip', 550]]) {
      g.fillStyle = 'rgba(30,37,43,0.10)';
      g.beginPath(); g.ellipse(x, 1116, 70, 10, 0, 0, Math.PI * 2); g.fill();
      drawPose(g, id, 'idle', x, 1116 + bob(x), { scale: 0.52 });
    }

    this.btn = button(g, 'START', 60, 1138, 600, 96, { sub: '出勤する', size: 38, letter: 6 });
    greenBand(g, H - 18, 18);
    if (this.best) text(g, `BEST  ${fmtNum(this.best)}`, W - 40, 858, { size: 22, font: FONT.en, weight: 600, color: BRAND.grey, align: 'right', letter: 2 });
    this.muteBtn = drawMute(g, W - 46, 92);
  }
  onTap(x, y) {
    if (hitTest(this.muteBtn, x, y)) { Sound.toggleMute(); return; }
    Sound.play('click');
    Game.go(new SelectScene());
  }
}

// ═════════════════════════════════════════════
class SelectScene {
  constructor() { this.time = 0; this.sel = -1; this.cards = []; this.pop = 0; }
  update(dt) { this.time += dt; this.pop = Math.max(0, this.pop - dt * 4); }
  draw(g) {
    studio(g);
    greenBand(g, 0, 14);
    text(g, 'STARTING LINEUP', 40, 76, { size: 62, font: FONT.en, weight: 800, color: BRAND.blue, align: 'left', letter: -1 });
    text(g, '先発メンバー ・ 本日の出場選手を選択', 42, 132, { size: 26, weight: 500, color: BRAND.charcoal, align: 'left' });
    this.muteBtn = drawMute(g, W - 46, 70);

    this.cards = [];
    CHARACTERS.forEach((ch, i) => {
      const x = 32, y = 172 + i * 314, w = 656, h = 294;
      const on = this.sel === i;
      const s = on ? 1 + this.pop * 0.02 : 1;
      g.save(); g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-(x + w / 2), -(y + h / 2));
      g.fillStyle = 'rgba(30,37,43,0.08)'; rr(g, x + 4, y + 8, w, h, 20); g.fill();
      g.fillStyle = '#fff'; rr(g, x, y, w, h, 20); g.fill();
      if (on) { g.lineWidth = 5; g.strokeStyle = BRAND.blue; rr(g, x, y, w, h, 20); g.stroke(); }
      // 사진
      g.save(); rr(g, x, y, 236, h, 20); g.clip();
      studio(g, x, y, 236, h, 0.6);
      drawPose(g, ch.id, on ? 'win' : 'idle', x + 118, y + h + 150, { scale: 0.9 });
      g.restore();
      // 정보
      const rx = x + 264;
      text(g, ch.jp, rx, y + 52, { size: 56, weight: 900, color: BRAND.ink, align: 'left' });
      text(g, ch.role, rx + 130, y + 56, { size: 20, font: FONT.en, weight: 600, color: BRAND.grey, align: 'left', letter: 2, maxW: 250 });
      text(g, ch.trait, rx, y + 100, { size: 26, weight: 500, color: BRAND.charcoal, align: 'left' });
      STAT_LABELS.forEach((sl, k) => {
        const yy = y + 140 + k * 29;
        text(g, sl.jp, rx, yy, { size: 21, weight: 700, color: BRAND.charcoal, align: 'left' });
        for (let b = 0; b < 5; b++) {
          g.fillStyle = b < ch.stats[sl.key] ? BRAND.blue : BRAND.line;
          rr(g, rx + 104 + b * 38, yy - 5, 32, 10, 5); g.fill();
        }
        text(g, sl.en, rx + 300, yy + 1, { size: 15, font: FONT.en, weight: 600, color: BRAND.grey, align: 'left', letter: 1 });
      });
      highlight(g, `必殺  ${ch.special.jp}`, rx, y + h - 26, { size: 22, weight: 900, align: 'left', maxW: 370 });
      g.restore();
      if (on) {
        g.fillStyle = BRAND.blue; rr(g, x + 14, y + 14, 120, 36, 18); g.fill();
        text(g, 'SELECTED', x + 74, y + 33, { size: 17, font: FONT.en, weight: 700, color: '#fff', letter: 2 });
      }
      this.cards.push({ x, y, w, h });
    });

    const ready = this.sel >= 0;
    this.startBtn = button(g, 'GAME START', 60, 1140, 600, 96, { sub: ready ? '試合開始' : '選手を選んでください', size: 38, letter: 4, alpha: ready ? 1 : 0.35 });
    greenBand(g, H - 18, 18);
  }
  onTap(x, y) {
    if (hitTest(this.muteBtn, x, y)) { Sound.toggleMute(); return; }
    const i = this.cards.findIndex((c) => hitTest(c, x, y));
    if (i >= 0) {
      if (this.sel === i) return this.start();
      this.sel = i; this.pop = 1; Sound.play('select'); return;
    }
    if (hitTest(this.startBtn, x, y) && this.sel >= 0) this.start();
  }
  onKey(k) {
    if (k === 'ArrowUp') { this.sel = (this.sel + 2) % 3; this.pop = 1; Sound.play('select'); }
    if (k === 'ArrowDown') { this.sel = (this.sel + 1) % 3; this.pop = 1; Sound.play('select'); }
    if ((k === ' ' || k === 'Enter') && this.sel >= 0) this.start();
  }
  start() { Sound.play('click'); Game.go(new GameScene(CHARACTERS[this.sel].id)); }
}

// ═════════════════════════════════════════════
//  경기 화면 (센터필드 중계 카메라 시점, 화이트 스튜디오)
// ═════════════════════════════════════════════
const HUD_H = 172;
const BOTTOM_Y = 1100;
const POS = {
  plate: { x: 360, y: 722 },
  zone: { x: 372, y: 598 },
  batter: { x: 226, y: 744 },
  pitcher: { x: 420, y: 1110, h: 390 },
  release: { x: 486, y: 790 },
};

class GameScene {
  constructor(charId, opts = {}) {
    this.ch = CHARACTERS.find((c) => c.id === charId);
    this.auto = opts.auto || 0;   // 1: 자동, 2: 자동(항상 퍼펙트)
    this.fx = new FX();
    const st = this.ch.stats;
    this.maxCaf = st.overtime; this.caf = this.maxCaf;
    this.winMult = BALANCE.nunchiBase + BALANCE.nunchiStep * st.nunchi;
    this.power = BALANCE.powerBase + BALANCE.powerStep * st.hoesik;
    Object.assign(this, { score: 0, shown: 0, combo: 0, maxCombo: 0, hr: 0, hits: 0, fouls: 0, misses: 0, gauge: 0, gaugeShown: 0, specials: 0 });
    this.specialArmed = false; this.specialQueued = false;
    this.pitchIndex = 0; this.minutes = BALANCE.startHour * 60; this.overtime = false; this.otLeft = 0;
    this.quotaHit = false;
    this.state = 'slide'; this.timer = 0; this.time = 0; this.hitstop = 0;
    this.pose = 'idle'; this.kick = 0; this.clockFlash = 0;
    this.ball = null; this.hitBall = null; this.pitch = null; this.judge = null; this.pitchCard = null; this.insert = null;
    this.say(pick(COMMENTARY.start));
    this.bubble = null;
    this.showSlide('start', 1.9);
    Sound.startBgm('game');
  }

  showSlide(kind, life) {
    const S = SLIDES[kind];
    this.slide = { img: S.img, head: fmtClock(this.minutes), kicker: kind === 'start' ? `${this.ch.jp} ・ ${this.ch.en}` : 'AFTER 6 — LIVE', jp: S.jp, en: S.en, jpSize: 72, t: 0, life };
    this.state = 'slide'; this.timer = 0;
  }

  say(str) { this.caption = { text: str, t: 0 }; }
  talk(str, life = 1.8) { this.bubble = { text: str, t: 0, life }; }

  // ── 진행 ───────────────────────────────
  update(dt) {
    this.time += dt;
    this.fx.update(dt);
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.timer += dt;
    this.kick = Math.max(0, this.kick - dt * 5);
    this.clockFlash = Math.max(0, this.clockFlash - dt * 2);
    this.shown += (this.score - this.shown) * Math.min(1, dt * 8);
    this.gaugeShown += (this.gauge - this.gaugeShown) * Math.min(1, dt * 6);
    if (this.caption) this.caption.t += dt;
    if (this.bubble) { this.bubble.t += dt; if (this.bubble.t > this.bubble.life) this.bubble = null; }
    if (this.slide) { this.slide.t += dt; if (this.slide.t > this.slide.life) this.slide = null; }
    if (this.insert) { this.insert.t += dt; if (this.insert.t > this.insert.life) this.insert = null; }
    if (this.judge) this.judge.t += dt;
    if (this.pitchCard) this.pitchCard.t += dt;
    if (this.hitBall) this.hitBall.t += dt;

    const now = Clock.now();
    switch (this.state) {
      case 'slide':
        if (!this.slide) {
          this.state = 'ready'; this.timer = 0;
          if (this.pitchIndex === 0 && !this.overtime) this.talk(this.ch.lines.intro, 2.2);
        }
        break;
      case 'ready':
        if (this.auto && this.gauge >= 100 && !this.specialArmed) this.trySpecial();
        if (this.specialQueued) { this.startCutin(); break; }
        if (this.timer > 0.7) this.startPitch();
        break;
      case 'windup':
        if (this.timer > 0.55) this.release(now);
        break;
      case 'flight': {
        const b = this.ball;
        const arrive = b.start + b.dur;
        if (this.auto && !b.swung && now >= arrive + b.autoErr) this.swing(now);
        if (!b.swung && now > arrive + BALANCE.window.foul * this.winMult * (this.specialArmed ? 3.5 : 1)) this.resolve('looking');
        break;
      }
      case 'result':
        if (this.timer > this.resultLife) this.afterPitch();
        break;
      case 'cutin':
        if (this.timer > 2.2) {
          this.specialArmed = true; this.gauge = 0;
          this.state = 'ready'; this.timer = -0.2;
          this.say(pick(COMMENTARY.armed));
        }
        break;
      case 'end':
        if (this.timer > 3.2) this.toResult();
        break;
    }
  }

  startPitch() {
    const weights = pitchWeights(this.pitchIndex, this.overtime);
    let id = weightedPick(weights);
    if (!this.overtime && this.pitchIndex === BALANCE.pitchesPerDay - 1) id = 'call'; // 17:30엔 반드시 "ちょっといい?"
    const P = PITCHES[id];
    const speed = this.overtime ? BALANCE.overtimeSpeed : 1 - BALANCE.speedupPerDay * (this.pitchIndex / BALANCE.pitchesPerDay);
    let dur = P.dur * speed;
    if (this.specialArmed) dur *= 1.6;
    this.pitch = { id, ...P, dur };
    this.pitchCard = { t: 0 };
    if (id === 'call' && Math.random() < 0.7) this.say(pick(COMMENTARY.call));
    if (id === 'bomb' && Math.random() < 0.5) this.say(pick(COMMENTARY.bomb));
    this.state = 'windup'; this.timer = 0;
  }

  release(now) {
    this.ball = { start: now, dur: this.pitch.dur, swung: false, autoErr: this.auto === 2 ? 0 : rand(-70, 70) };
    this.state = 'flight'; this.timer = 0;
    Sound.play('throw');
  }

  ballPos(now) {
    const b = this.ball, P = this.pitch;
    const t = (now - b.start) / b.dur;
    let s;
    if (t <= 1) {
      const u = clamp(t, 0, 1);
      if (P.profile === 'bomb') s = u < 0.6 ? 0.25 * u / 0.6 : 0.25 + 0.75 * Math.pow((u - 0.6) / 0.4, 1.2);
      else if (P.profile === 'call') s = u < 0.35 ? 0.5 * u / 0.35 : u < 0.7 ? 0.5 : 0.5 + 0.5 * (u - 0.7) / 0.3;
      else s = 0.7 * u + 0.3 * u * u;
      const p0 = POS.release, p2 = POS.zone;
      const p1 = { x: (p0.x + p2.x) / 2 + P.bend, y: (p0.y + p2.y) / 2 - 50 };
      const x = (1 - s) * (1 - s) * p0.x + 2 * (1 - s) * s * p1.x + s * s * p2.x;
      const y = (1 - s) * (1 - s) * p0.y + 2 * (1 - s) * s * p1.y + s * s * p2.y;
      const wob = (P.profile === 'call' && t > 0.35 && t < 0.7) ? Math.sin(now / 30) * 4 : 0;
      return { x: x + wob, y, r: lerp(21, 9, s), t, paused: wob !== 0 };
    }
    const k = Math.min(1, (t - 1) * 3);
    return { x: POS.zone.x - 14 * k, y: POS.zone.y + 30 * k, r: 9 - 3 * k, t, gone: k >= 1 };
  }

  swing(now) {
    if (this.state !== 'flight' || this.ball.swung) return;
    this.ball.swung = true;
    const err = now - (this.ball.start + this.ball.dur) - BALANCE.calibrationMs;
    const w = BALANCE.window, m = this.winMult * (this.specialArmed ? 3.5 : 1), a = Math.abs(err);
    let res = a <= w.perfect * m ? 'hr' : a <= w.good * m ? 'hit' : a <= w.foul * m ? 'foul' : 'whiff';
    if (this.specialArmed && res !== 'whiff') res = 'special';
    this.pose = res === 'special' ? 'special' : 'swing';
    this.kick = 1;
    Sound.play('swing');
    this.resolve(res, err);
  }

  addGauge(kind) {
    const g = BALANCE.gauge[kind]; if (!g) return;
    const before = this.gauge;
    this.gauge = Math.min(100, this.gauge + g[0] + g[1] * this.ch.stats.abu);
    if (before < 100 && this.gauge >= 100) { Sound.play('gaugeFull'); this.fx.label('必殺 READY', 560, 1040, { size: 30, life: 1.4, delay: 0.6 }); }
  }

  addScore(kind) {
    const bonus = 1 + Math.min(this.combo, BALANCE.comboCap) * BALANCE.comboStep;
    const pts = Math.round(BALANCE.score[kind] * this.power * bonus / 10) * 10;
    this.score += pts;
    if (!this.quotaHit && this.score >= BALANCE.quota) {
      this.quotaHit = true;
      this.fx.label('ノルマ達成。 TARGET CLEAR', W / 2, 470, { size: 40, life: 1.6, delay: 0.9 });
    }
    return pts;
  }

  // 결과 인서트 컷 (스토리보드 이미지)
  showInsert(res, life) {
    const J = JUDGE[res];
    this.insert = {
      img: INSERTS[res], t: 0, life,
      head: J.en, jp: res === 'special' ? this.ch.special.jp : J.jp, kicker: 'REPLAY', headSize: 104,
      en: res === 'special' ? this.ch.special.en : null,
    };
  }

  resolve(res, err = 0) {
    const now = Clock.now();
    const bp = this.ballPos(Math.min(now, this.ball.start + this.ball.dur));
    const L = this.ch.lines, fx = this.fx, J = JUDGE[res];
    this.state = 'result'; this.timer = 0; this.lastRes = res;
    const center = [POS.zone.x, POS.zone.y];
    const timing = err < 0 ? 'EARLY' : 'LATE';
    switch (res) {
      case 'special': {
        const pts = this.addScore('special');
        this.hr++; this.specials++; this.combo++; this.specialArmed = false;
        this.hitBall = { x: bp.x, y: bp.y, tx: W / 2, ty: HUD_H - 40, t: -0.75, life: 1.0, r: bp.r * 1.4 };
        fx.burst({ shake: 20, flash: 0.9, flashColor: BRAND.green, lines: 1.4, center });
        fx.sfxText(J.sfx, 460, 520, { size: 100, life: 1.6, delay: 0.75, maxW: 380 });
        fx.popup(`+${fmtNum(pts)}`, 470, 660);
        fx.papers(bp.x, bp.y, 22, 1.4);
        this.judge = { en: J.en, jp: this.ch.special.jp, t: -0.75 };
        this.talk(this.ch.special.quote, 2.4);
        this.say(pick(COMMENTARY.hr));
        this.showInsert('special', 0.75);
        this.hitstop = 0.1; this.resultLife = 2.3;
        Sound.play('homerun');
        break;
      }
      case 'hr': {
        const pts = this.addScore('hr');
        this.hr++; this.combo++; this.addGauge('hr');
        this.hitBall = { x: bp.x, y: bp.y, tx: rand(220, 500), ty: HUD_H + 10, t: -0.6, life: 0.9, r: bp.r * 1.3 };
        fx.burst({ shake: 14, flash: 0.6, lines: 0.9, center });
        fx.sfxText(J.sfx, 460, 520, { size: 92, life: 1.1, delay: 0.6, maxW: 380 });
        fx.popup(`+${fmtNum(pts)}`, 470, 660);
        fx.papers(bp.x, bp.y, 14, 1.1);
        this.judge = { en: J.en, jp: J.jp, t: -0.6 };
        this.talk(pick(L.hr)); this.say(pick(COMMENTARY.hr));
        this.showInsert('hr', 0.6);
        this.hitstop = 0.08; this.resultLife = 1.7;
        Sound.play('homerun');
        break;
      }
      case 'hit': {
        const pts = this.addScore('hit');
        this.hits++; this.combo++; this.addGauge('hit');
        const side = Math.random() < 0.5 ? -1 : 1;
        this.hitBall = { x: bp.x, y: bp.y, tx: W / 2 + side * rand(220, 330), ty: rand(440, 520), t: 0, life: 0.6, r: bp.r };
        fx.burst({ shake: 7, flash: 0.25, lines: 0.35, center });
        fx.sfxText(J.sfx, 460, 520, { size: 84, life: 0.9, maxW: 420 });
        fx.popup(`+${fmtNum(pts)}`, 470, 660);
        fx.papers(bp.x, bp.y, 6, 0.8);
        this.judge = { en: J.en, jp: J.jp, sub: timing, t: 0 };
        if (Math.random() < 0.6) this.talk(pick(L.hit));
        this.say(pick(COMMENTARY.hit));
        this.hitstop = 0.05; this.resultLife = 1.15;
        Sound.play('hit');
        break;
      }
      case 'foul': {
        this.addScore('foul'); this.fouls++; this.addGauge('foul');
        const side = err < 0 ? -1 : 1;
        this.hitBall = { x: bp.x, y: bp.y, tx: W / 2 + side * 520, ty: 300, t: 0, life: 0.5, r: bp.r };
        fx.burst({ shake: 4 });
        fx.sfxText(J.sfx, 460, 520, { size: 72, life: 0.8, maxW: 400 });
        this.judge = { en: J.en, jp: J.jp, sub: timing, t: 0 };
        this.say(pick(COMMENTARY.foul));
        this.resultLife = 0.95;
        Sound.play('foul');
        break;
      }
      case 'whiff':
      case 'looking': {
        this.caf--; this.misses++; this.combo = 0;
        this.pose = res === 'whiff' ? 'miss' : 'lose';
        if (res === 'whiff') { this.say(pick(COMMENTARY.miss)); Sound.play('whiff'); fx.sfxText(J.sfx, 460, 520, { size: 84, life: 0.9, delay: 0.55, color: BRAND.charcoal, maxW: 420 }); }
        else { this.say(pick(COMMENTARY.looking)); Sound.play('strike'); }
        this.judge = { en: J.en, jp: J.jp, sub: res === 'whiff' ? timing : null, t: -0.55, miss: true };
        this.showInsert(res, 0.55);
        if (this.specialArmed) this.specialArmed = false;
        this.talk(pick(L.miss));
        this.resultLife = 1.4;
        break;
      }
    }
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (this.combo >= 2 && (res === 'hr' || res === 'hit' || res === 'special')) {
      this.fx.label(`${this.combo} COMBO  ${this.combo}連続`, 180, 470, { size: 30, life: 1.1, delay: res === 'hit' ? 0.15 : 0.8 });
    }
  }

  afterPitch() {
    this.pose = 'idle'; this.ball = null; this.hitBall = null; this.pitchCard = null; this.judge = null;
    if (this.caf <= 0) return this.finish('burnout');
    this.pitchIndex++;
    this.minutes += BALANCE.minutesPerPitch;
    this.clockFlash = 1; Sound.play('tick');
    if (!this.overtime) {
      if (this.minutes === BALANCE.lunchHour * 60) {
        this.caf = Math.min(this.maxCaf, this.caf + 1);
        this.say(pick(COMMENTARY.lunch)); Sound.play('chime');
        return this.showSlide('lunch', 1.7);
      }
      if (this.minutes >= BALANCE.endHour * 60) {
        if (this.score >= BALANCE.quota) return this.finish('kaltoe');
        this.overtime = true; this.otLeft = BALANCE.overtimePitches;
        this.say(pick(COMMENTARY.overtime));
        Sound.startBgm('overtime');
        return this.showSlide('overtime', 2.2);
      }
    } else {
      this.otLeft--;
      if (this.score >= BALANCE.quota) return this.finish('overtime_clear');
      if (this.otLeft <= 0) return this.finish('overtime_fail');
    }
    this.state = 'ready'; this.timer = 0;
  }

  startCutin() {
    this.specialQueued = false;
    this.state = 'cutin'; this.timer = 0;
    this.say(pick(COMMENTARY.special));
    Sound.play('cutin');
  }

  finish(ending) {
    this.ending = ending;
    const E = ENDINGS[ending];
    this.state = 'end'; this.timer = 0;
    this.pose = E.pose;
    Sound.stopBgm();
    Sound.play(E.pose === 'win' ? 'fanfare' : 'sad');
    this.slide = { img: E.img, head: fmtClock(this.minutes), kicker: 'END OF THE DAY', jp: E.jp, en: E.en, jpSize: 76, quote: `「${E.pose === 'win' ? this.ch.lines.win : this.ch.lines.lose}」`, hint: 'TAP  ▶  本日の業務成績', t: 0, life: 99 };
  }

  toResult() {
    if (this.left) return; this.left = true;
    const r = {
      charId: this.ch.id, ending: this.ending, score: this.score, homeruns: this.hr, hits: this.hits,
      maxCombo: this.maxCombo, misses: this.misses, specials: this.specials, leaveAt: this.minutes,
    };
    r.grade = BALANCE.grades.find(([min]) => r.score >= min)[1];
    r.title = pickTitle(r);
    Game.go(new ResultScene(r));
  }

  // ── 입력 ───────────────────────────────
  onTap(x, y) {
    if (this.state !== 'flight' && hitTest(this.muteBtn, x, y)) { Sound.toggleMute(); return; }
    if (this.state === 'end') { if (this.timer > 1) this.toResult(); return; }
    if (this.state === 'flight') return this.swing(Clock.now());
    if (hitTest(this.spBtn, x, y)) return this.trySpecial();
  }
  onKey(k) {
    if (k === ' ' || k === 'Enter') {
      if (this.state === 'flight') this.swing(Clock.now());
      else if (this.state === 'end' && this.timer > 1) this.toResult();
    }
    if (k === 's' || k === 'S') this.trySpecial();
  }
  trySpecial() {
    if (this.gauge < 100 || this.specialArmed || this.specialQueued || this.state === 'flight' || this.state === 'end' || this.state === 'cutin') return;
    if (this.state === 'ready' || this.state === 'windup') { this.pitch = null; this.pitchCard = null; this.startCutin(); }
    else this.specialQueued = true;
    Sound.play('click');
  }

  // ── 그리기 ─────────────────────────────
  draw(g) {
    const now = Clock.now();
    const [ox, oy] = this.fx.offset();
    g.save(); g.translate(ox, oy);
    this.drawField(g);
    this.fx.drawUnder(g);
    this.drawBatter(g);
    this.drawRing(g, now);
    this.drawBallNow(g, now);
    this.drawPitcher(g);
    this.drawHitBall(g);
    if (this.overtime) { g.fillStyle = 'rgba(20,40,90,0.10)'; g.fillRect(-40, HUD_H, W + 80, BOTTOM_Y - HUD_H); }
    this.fx.draw(g);
    g.restore();
    this.drawBubble(g);
    this.drawPitchCard(g);
    this.drawJudge(g);
    this.drawHUD(g);
    this.drawBottom(g);
    if (this.state === 'ready' && this.pitchIndex === 0 && !this.overtime && !this.slide) {
      highlight(g, 'リングに重なった瞬間にタップ', W / 2, 1000, { size: 30, weight: 900 });
      text(g, 'TAP WHEN THE BALL HITS THE RING', W / 2, 1052, { size: 22, font: FONT.en, weight: 700, color: BRAND.ink, letter: 2, stroke: '#fff', strokeW: 6 });
    }
    if (this.insert) drawSlide(g, this.insert, this.time);
    if (this.slide) drawSlide(g, this.slide, this.time);
    if (this.state === 'cutin') this.drawCutin(g);
  }

  drawField(g) {
    // 스튜디오 벽 + 바닥
    const top = HUD_H;
    const sweep = g.createLinearGradient(0, top, 0, BOTTOM_Y);
    sweep.addColorStop(0, '#F8FAFD'); sweep.addColorStop(0.3, '#EEF2F9'); sweep.addColorStop(0.55, '#E4EAF4'); sweep.addColorStop(1, '#D2DBEB');
    g.fillStyle = sweep; g.fillRect(-40, top, W + 80, BOTTOM_Y - top + 40);
    const vig = g.createRadialGradient(W / 2, 640, 200, W / 2, 640, 620);
    vig.addColorStop(0, 'rgba(255,255,255,0.35)'); vig.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = vig; g.fillRect(-40, top, W + 80, BOTTOM_Y - top);
    // 벽 슬로건 (스토리보드 04/05)
    text(g, '野球は、本気の仕事だ。', 36, 212, { size: 22, weight: 700, color: BRAND.blue, align: 'left' });
    text(g, '18時以降に会いましょう。', W - 36, 212, { size: 22, weight: 700, color: BRAND.blue, align: 'right' });
    text(g, 'BASEBALL IS SERIOUS BUSINESS', W / 2, 258, { size: 50, font: FONT.en, weight: 600, color: BRAND.blue, maxW: 660 });
    // 바닥 라인
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(POS.plate.x, POS.plate.y); g.lineTo(-160, BOTTOM_Y); g.moveTo(POS.plate.x, POS.plate.y); g.lineTo(W + 160, BOTTOM_Y); g.stroke();
    g.lineWidth = 2;
    g.strokeRect(POS.plate.x - 165, POS.plate.y - 22, 100, 46);
    g.strokeRect(POS.plate.x + 65, POS.plate.y - 22, 100, 46);
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(POS.plate.x - 26, POS.plate.y - 8); g.lineTo(POS.plate.x + 26, POS.plate.y - 8); g.lineTo(POS.plate.x + 26, POS.plate.y + 2); g.lineTo(POS.plate.x, POS.plate.y + 12); g.lineTo(POS.plate.x - 26, POS.plate.y + 2); g.closePath(); g.fill();
    g.fillStyle = BRAND.orange; g.beginPath(); g.arc(POS.plate.x, POS.plate.y - 1, 4, 0, Math.PI * 2); g.fill();
    // 오후가 될수록 창가 빛
    const day = clamp((this.minutes - 540) / 540, 0, 1);
    if (day > 0.6 && !this.overtime) {
      g.fillStyle = `rgba(255,145,90,${(day - 0.6) * 0.18})`; g.fillRect(-40, top, W + 80, BOTTOM_Y - top);
    }
  }

  drawBatter(g) {
    const B = POS.batter;
    if (this.specialArmed || this.state === 'cutin') {
      g.save();
      const pulse = 0.35 + Math.sin(this.time * 8) * 0.15;
      const gl = g.createRadialGradient(B.x, B.y - 240, 40, B.x, B.y - 240, 300);
      gl.addColorStop(0, `rgba(92,255,104,${pulse})`); gl.addColorStop(1, 'rgba(92,255,104,0)');
      g.fillStyle = gl; g.fillRect(B.x - 320, B.y - 560, 640, 640);
      g.restore();
    }
    g.fillStyle = 'rgba(30,37,43,0.14)';
    g.beginPath(); g.ellipse(B.x, B.y, 100, 14, 0, 0, Math.PI * 2); g.fill();
    const bob = this.pose === 'idle' ? Math.sin(this.time * 2.4) * 0.006 : 0;
    drawPose(g, this.ch.id, this.pose, B.x, B.y, { squash: this.kick * 0.05 + bob, rot: this.kick * -0.04 });
  }

  drawPitcher(g) {
    const p = Assets.pitcher; if (!p) return;
    const P = POS.pitcher;
    const s = P.h / p.h;
    let lift = 0, sq = 0, lean = 0;
    if (this.state === 'windup') { const k = this.timer / 0.55; lift = Math.sin(k * Math.PI) * 14; sq = -Math.sin(k * Math.PI) * 0.03; }
    if (this.state === 'flight' && this.timer < 0.2) { lean = (1 - this.timer / 0.2) * 0.05; }
    g.fillStyle = 'rgba(30,37,43,0.14)';
    g.beginPath(); g.ellipse(P.x, P.y, 90, 14, 0, 0, Math.PI * 2); g.fill();
    g.save();
    g.translate(P.x, P.y - lift);
    g.rotate(lean);
    g.scale(s * (1 - sq), s * (1 + sq));
    g.drawImage(p.canvas, -p.w / 2, -p.h);
    g.restore();
    text(g, `${PITCHER.en}  ${PITCHER.jp}`, P.x + 100, P.y - 330, { size: 20, font: FONT.jp, weight: 700, color: BRAND.charcoal, align: 'left' });
    g.fillStyle = BRAND.green; g.fillRect(P.x + 100, P.y - 312, 40, 4);
  }

  drawRing(g, now) {
    if (this.state !== 'flight' || this.ball.swung) return;
    const remain = this.ball.start + this.ball.dur - now;
    const Z = POS.zone;
    g.save();
    g.strokeStyle = 'rgba(0,101,247,0.45)'; g.lineWidth = 2; g.setLineDash([6, 6]);
    g.beginPath(); g.arc(Z.x, Z.y, 24, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.restore();
    if (remain > BALANCE.ringMs || remain < -60) return;
    const k = clamp(remain / BALANCE.ringMs, 0, 1);
    const r = lerp(24, 130, k);
    g.save();
    g.strokeStyle = this.specialArmed ? BRAND.green : BRAND.blue; g.lineWidth = lerp(7, 3, k);
    g.globalAlpha = 1 - k * 0.5;
    g.beginPath(); g.arc(Z.x, Z.y, r, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  drawBallNow(g, now) {
    if (!this.ball || this.hitBall) return;
    if (this.state !== 'flight' && this.state !== 'result') return;
    const p = this.ballPos(now);
    if (p.gone || p.t < 0) return;
    g.fillStyle = 'rgba(30,37,43,0.12)';
    g.beginPath(); g.ellipse(p.x, lerp(POS.pitcher.y - 20, POS.plate.y, clamp(p.t, 0, 1)), p.r, p.r * 0.35, 0, 0, Math.PI * 2); g.fill();
    drawBall(g, p.x, p.y, p.r, now / 60);
    if (p.paused) text(g, '!?', p.x + 34, p.y - 30, { size: 44, font: FONT.en, weight: 800, color: BRAND.orange, stroke: '#fff', strokeW: 6 });
  }

  drawHitBall(g) {
    const b = this.hitBall; if (!b || b.t < 0) return;
    const k = clamp(b.t / b.life, 0, 1);
    const e = easeOutCubic(k);
    const x = lerp(b.x, b.tx, e), y = lerp(b.y, b.ty, e) - Math.sin(k * Math.PI) * 120;
    const r = lerp(b.r, b.r * 0.35, k);
    g.save(); g.strokeStyle = 'rgba(0,101,247,0.25)'; g.lineWidth = r * 1.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(lerp(b.x, x, 0.7), lerp(b.y, y, 0.7)); g.lineTo(x, y); g.stroke(); g.restore();
    if (k < 1) drawBall(g, x, y, r, this.time * 20);
    else if (!b.tw) { b.tw = true; if (this.lastRes === 'hr' || this.lastRes === 'special') this.fx.twinkle(x, y); }
  }

  drawJudge(g) {
    const j = this.judge; if (!j || this.state !== 'result' || j.t < 0) return;
    const k = easeOutCubic(clamp(j.t / 0.2, 0, 1));
    const y = 930 + (1 - k) * 30;
    text(g, j.en, W / 2, y, { size: 84, font: FONT.en, weight: 800, color: j.miss ? BRAND.charcoal : BRAND.blue, stroke: '#fff', strokeW: 10, alpha: k, maxW: 660, letter: -1 });
    if (j.jp) highlight(g, j.jp, W / 2, y + 74, { size: 36, weight: 900, alpha: k, maxW: 600, bg: j.miss ? '#fff' : BRAND.green, color: j.miss ? BRAND.red : BRAND.blue });
    if (j.sub) text(g, j.sub, W / 2, y - 62, { size: 22, font: FONT.en, weight: 700, color: BRAND.grey, letter: 6, alpha: k, stroke: '#fff', strokeW: 6 });
  }

  drawBubble(g) {
    const b = this.bubble; if (!b || this.state === 'cutin') return;
    const p = clamp(b.t / 0.15, 0, 1);
    const lines = wrapLines(g, b.text, 400, { size: 28, weight: 700 });
    g.save(); setFont(g, { size: 28, weight: 700 });
    const tw = Math.max(...lines.map((l) => g.measureText(l).width));
    g.restore();
    const w = tw + 44, h = 30 + lines.length * 38;
    const x = clamp(POS.batter.x + 46, 20, W - w - 20), y = 290;
    g.save();
    g.globalAlpha = p;
    g.fillStyle = 'rgba(30,37,43,0.10)'; rr(g, x + 3, y + 5, w, h, 16); g.fill();
    g.fillStyle = '#fff'; rr(g, x, y, w, h, 16); g.fill();
    g.beginPath(); g.moveTo(x + 6, y + h - 26); g.lineTo(x - 16, y + h - 4); g.lineTo(x + 30, y + h); g.closePath(); g.fill();
    g.fillStyle = BRAND.green; g.fillRect(x, y + 12, 5, h - 24);
    g.restore();
    lines.forEach((l, i) => text(g, l, x + 22, y + 34 + i * 38, { size: 28, weight: 700, color: BRAND.ink, align: 'left', alpha: p }));
  }

  drawPitchCard(g) {
    if (!this.pitchCard || !this.pitch || (this.state !== 'windup' && this.state !== 'flight')) return;
    const k = easeOutCubic(clamp(this.pitchCard.t / 0.25, 0, 1));
    const w = 330, h = 92;
    const x = W - 24 - w + (1 - k) * 380, y = 404;
    g.save();
    g.fillStyle = 'rgba(30,37,43,0.10)'; rr(g, x + 3, y + 5, w, h, 14); g.fill();
    g.fillStyle = '#fff'; rr(g, x, y, w, h, 14); g.fill();
    g.fillStyle = BRAND.blue; g.fillRect(x, y + 14, 6, h - 28);
    g.restore();
    text(g, `PITCH  ${String(this.pitchIndex + 1).padStart(2, '0')}`, x + 24, y + 26, { size: 17, font: FONT.en, weight: 700, color: BRAND.grey, align: 'left', letter: 3 });
    text(g, this.pitch.jp, x + 24, y + 60, { size: 32, weight: 900, color: BRAND.ink, align: 'left', maxW: w - 44 });
  }

  drawHUD(g) {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, HUD_H);
    greenBand(g, 0, 10);
    g.fillStyle = BRAND.line; g.fillRect(0, HUD_H - 2, W, 2);
    // 시계
    drawClock(g, 84, 90, 58, this.minutes);
    const ot = this.overtime;
    text(g, fmtClock(this.minutes), 164, 70, { size: 62, font: FONT.en, weight: 700, color: ot ? BRAND.red : BRAND.ink, align: 'left', scale: 1 + this.clockFlash * 0.06 });
    text(g, ot ? `OVERTIME 残業 ・ あと${this.otLeft}球` : 'WORK TIME 業務時間', 166, 114, { size: 20, weight: 700, color: ot ? BRAND.red : BRAND.grey, align: 'left' });
    // 카페인
    for (let i = 0; i < this.maxCaf; i++) drawCup(g, 180 + i * 36, 146, 13, i < this.caf);
    text(g, 'COFFEE', 180 + this.maxCaf * 36 - 6, 147, { size: 17, font: FONT.en, weight: 700, color: BRAND.grey, align: 'left', letter: 2 });
    // 실적
    text(g, 'PERFORMANCE 業務実績', W - 28, 40, { size: 20, weight: 700, color: BRAND.grey, align: 'right' });
    text(g, fmtNum(Math.round(this.shown / 10) * 10), W - 28, 88, { size: 58, font: FONT.en, weight: 800, color: BRAND.blue, align: 'right' });
    const q = clamp(this.shown / BALANCE.quota, 0, 1);
    g.fillStyle = BRAND.line; g.fillRect(W - 268, 122, 240, 8);
    g.fillStyle = q >= 1 ? BRAND.green : BRAND.blue; g.fillRect(W - 268, 122, 240 * q, 8);
    text(g, `TARGET ${fmtNum(BALANCE.quota)}`, W - 28, 150, { size: 18, font: FONT.en, weight: 700, color: BRAND.grey, align: 'right', letter: 2 });
  }

  drawBottom(g) {
    const y = BOTTOM_Y;
    g.fillStyle = '#fff'; g.fillRect(0, y, W, H - y);
    greenBand(g, y, 8);
    g.fillStyle = BRAND.blue; rr(g, 24, y + 28, 82, 38, 19); g.fill();
    text(g, '実況', 65, y + 48, { size: 22, weight: 900, color: '#fff' });
    text(g, 'LIVE', 120, y + 48, { size: 18, font: FONT.en, weight: 700, color: BRAND.grey, align: 'left', letter: 3 });
    if (this.caption) {
      const n = Math.floor(this.caption.t * 28);
      wrapText(g, this.caption.text.slice(0, n), 26, y + 104, 520, 42, { size: 29, weight: 700, color: BRAND.ink });
    }
    // 필살 버튼 + 게이지 링
    const full = this.gauge >= 100;
    const bx = 638, by = y + 92, R = 56;
    const pulse = full && !this.specialArmed ? 1 + Math.sin(this.time * 8) * 0.05 : 1;
    g.save(); g.translate(bx, by); g.scale(pulse, pulse);
    g.lineWidth = 8; g.strokeStyle = BRAND.line;
    g.beginPath(); g.arc(0, 0, R + 8, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = this.specialArmed ? BRAND.green : BRAND.orange; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, R + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(this.specialArmed ? 1 : this.gaugeShown / 100, 0, 1)); g.stroke();
    g.fillStyle = this.specialArmed ? BRAND.green : full ? BRAND.blue : '#F1F4F9';
    g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.restore();
    const on = full || this.specialArmed;
    text(g, '必殺', bx, by - 6, { size: 34, weight: 900, color: this.specialArmed ? BRAND.blue : on ? '#fff' : BRAND.grey, scale: pulse });
    text(g, this.specialArmed ? 'READY' : this.specialQueued ? 'NEXT' : full ? 'TAP!' : `${Math.floor(this.gauge)}%`, bx, by + 26, { size: 17, font: FONT.en, weight: 700, color: this.specialArmed ? BRAND.blue : on ? '#fff' : BRAND.grey, letter: 1 });
    this.spBtn = { x: bx - 70, y: by - 70, w: 140, h: 140 };
    this.muteBtn = drawMute(g, 520, BOTTOM_Y + 48);
  }

  drawCutin(g) {
    const t = this.timer, ch = this.ch;
    const a = clamp(t / 0.12, 0, 1);
    g.save(); g.globalAlpha = a;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    studio(g, 0, 560, W, H - 560, 0.5);
    greenBand(g, 0, 28); greenBand(g, H - 28, 28);
    // 인서트: 배트 그립 클로즈업
    const k = easeOutCubic(clamp(t / 0.35, 0, 1));
    g.save(); g.beginPath(); g.rect(0, 100, W, 405); g.clip();
    drawCover(g, Assets.scenes.grip, (1 - k) * W, 100, W, 405, 1.05 + t * 0.03);
    g.restore();
    g.restore();
    // 기술명
    const k2 = clamp((t - 0.35) / 0.25, 0, 1);
    if (k2 > 0) {
      text(g, 'SPECIAL MOVE  必殺技', 40, 560, { size: 24, font: FONT.jp, weight: 700, color: BRAND.grey, align: 'left', alpha: k2, letter: 3 });
      highlight(g, ch.special.jp, 40, 636, { size: 60, weight: 900, align: 'left', alpha: k2, maxW: 640 });
      text(g, ch.special.en, 42, 712, { size: 34, font: FONT.en, weight: 800, color: BRAND.blue, align: 'left', alpha: k2, maxW: 640, letter: 1 });
    }
    // 캐릭터
    const k3 = easeOutCubic(clamp((t - 0.5) / 0.35, 0, 1));
    if (k3 > 0) {
      g.fillStyle = 'rgba(30,37,43,0.12)'; g.beginPath(); g.ellipse(500, 1210, 120, 16, 0, 0, Math.PI * 2); g.fill();
      drawPose(g, ch.id, 'special', lerp(W + 260, 500, k3), 1210, { scale: 0.95 });
    }
    const k4 = clamp((t - 0.9) / 0.2, 0, 1);
    if (k4 > 0) wrapText(g, `「${ch.special.quote}」`, 40, 860, 300, 44, { size: 30, weight: 700, color: BRAND.ink, alpha: k4 }, 3);
  }
}

function weightedPick(weights) {
  const entries = Object.entries(weights);
  let r = Math.random() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) { if ((r -= w) <= 0) return k; }
  return entries[0][0];
}

// ═════════════════════════════════════════════
//  本日の業務成績 (결과 화면)
// ═════════════════════════════════════════════
class ResultScene {
  constructor(r) {
    this.r = r; this.time = 0;
    this.ch = CHARACTERS.find((c) => c.id === r.charId);
    this.E = ENDINGS[r.ending];
    this.prevBest = getBest();
    this.newBest = r.score > this.prevBest;
    if (this.newBest) setBest(r.score);
    this.toast = null;
    const d = new Date();
    this.date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }
  update(dt) { this.time += dt; if (this.toast) { this.toast.t += dt; if (this.toast.t > 2) this.toast = null; } }
  draw(g) {
    const t = this.time, r = this.r, E = this.E;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    greenBand(g, 0, 14);
    const enter = easeOutCubic(clamp(t / 0.4, 0, 1));
    g.save(); g.globalAlpha = enter; g.translate(0, (1 - enter) * 40);

    text(g, 'DAILY PERFORMANCE REPORT', 40, 56, { size: 22, font: FONT.en, weight: 700, color: BRAND.grey, align: 'left', letter: 4 });
    text(g, '本日の業務成績', 38, 110, { size: 60, weight: 900, color: BRAND.ink, align: 'left' });
    text(g, `${this.date}  ・  AFTER 6 人事部`, 40, 158, { size: 22, weight: 500, color: BRAND.grey, align: 'left' });

    // 헤더 이미지 (엔딩 컷)
    g.save(); g.beginPath(); g.rect(0, 188, W, 260); g.clip();
    drawCover(g, Assets.scenes[E.reportImg], 0, 188, W, 260, 1.0, 0.5, 0.5);
    g.restore();
    highlight(g, E.jp, 40, 410, { size: 40, weight: 900, align: 'left' });

    // 포즈
    g.save(); g.beginPath(); g.rect(400, 188, 320, 560); g.clip();
    g.fillStyle = 'rgba(30,37,43,0.12)'; g.beginPath(); g.ellipse(560, 742, 110, 14, 0, 0, Math.PI * 2); g.fill();
    drawPose(g, this.ch.id, E.pose, 560, 744, { scale: 0.98 });
    g.restore();

    // 항목
    const rows = [
      ['職種', `${this.ch.jp}  ${this.ch.en}`],
      ['退勤時刻', r.ending === 'burnout' ? `${fmtClock(r.leaveAt)} 早退` : fmtClock(r.leaveAt)],
      ['業務実績', fmtNum(r.score)],
      ['目標', fmtNum(BALANCE.quota)],
      ['本塁打', `${r.homeruns}`],
      ['安打', `${r.hits}`],
      ['最大連続', `${r.maxCombo}`],
      ['必殺技', `${r.specials}`],
    ];
    rows.forEach(([k, v], i) => {
      const y = 492 + i * 50;
      const show = clamp((t - 0.3 - i * 0.06) / 0.15, 0, 1);
      text(g, k, 40, y, { size: 24, weight: 500, color: BRAND.grey, align: 'left', alpha: show });
      text(g, v, 400, y, { size: 30, font: k === '職種' || k === '退勤時刻' ? FONT.jp : FONT.en, weight: 700, color: k === '業務実績' ? BRAND.blue : BRAND.ink, align: 'right', alpha: show, maxW: 220 });
      g.fillStyle = BRAND.line; g.fillRect(40, y + 24, 360, 2);
    });

    // 인사평가 / 칭호
    g.fillStyle = BRAND.ink; g.fillRect(40, 900, 640, 3);
    const gk = clamp((t - 1.0) / 0.25, 0, 1);
    text(g, '人事評価', 40, 940, { size: 24, weight: 500, color: BRAND.grey, align: 'left' });
    text(g, 'GRADE', 40, 970, { size: 18, font: FONT.en, weight: 700, color: BRAND.grey, align: 'left', letter: 3 });
    text(g, r.grade, 200, 972, { size: 120, font: FONT.en, weight: 800, color: BRAND.blue, scale: lerp(1.8, 1, easeOutBack(gk)), alpha: gk });
    text(g, '称号', 300, 940, { size: 24, weight: 500, color: BRAND.grey, align: 'left' });
    if (gk > 0) highlight(g, r.title, 300, 992, { size: 38, weight: 900, align: 'left', alpha: gk, maxW: 380 });
    text(g, `「${E.pose === 'win' ? this.ch.lines.win : this.ch.lines.lose}」`, 40, 1062, { size: 26, weight: 500, color: BRAND.charcoal, align: 'left', maxW: 640 });
    g.restore();

    // 도장 쾅
    const sk = clamp((t - 1.4) / 0.18, 0, 1);
    if (sk > 0) {
      const s = lerp(2.0, 1, easeOutCubic(sk));
      g.save(); g.translate(320, 300); g.scale(s, s); g.translate(-320, -300);
      stamp(g, E.stamp, 320, 300, 74, BRAND.red, -0.22, Math.min(1, sk * 1.2) * 0.9);
      g.restore();
      if (!this.stamped && sk >= 1) { this.stamped = true; Sound.play('foul'); }
    }
    if (this.newBest && t > 1.6) text(g, 'NEW BEST!', W - 40, 158, { size: 26, font: FONT.en, weight: 800, color: BRAND.red, align: 'right', letter: 2 });

    // 버튼
    this.btns = {
      retry: button(g, 'RETRY', 28, 1120, 212, 100, { sub: 'もう一度', size: 32, letter: 2 }),
      change: button(g, 'CHANGE', 254, 1120, 212, 100, { sub: '選手交代', size: 32, letter: 2, kind: 'line' }),
      share: button(g, 'SHARE', 480, 1120, 212, 100, { sub: '共有する', size: 32, letter: 2, kind: 'green' }),
    };
    greenBand(g, H - 18, 18);
    this.muteBtn = drawMute(g, W - 46, 60);
    if (this.toast) {
      const a = this.toast.t > 1.6 ? 1 - (this.toast.t - 1.6) / 0.4 : 1;
      g.save(); g.globalAlpha = a; g.fillStyle = BRAND.ink; rr(g, 110, 1036, 500, 64, 32); g.fill(); g.restore();
      text(g, this.toast.text, W / 2, 1068, { size: 26, weight: 700, color: '#fff', alpha: a });
    }
  }
  onTap(x, y) {
    if (hitTest(this.muteBtn, x, y)) { Sound.toggleMute(); return; }
    if (this.time < 0.8 || !this.btns) return;
    if (hitTest(this.btns.retry, x, y)) { Sound.play('click'); Game.go(new GameScene(this.r.charId)); }
    else if (hitTest(this.btns.change, x, y)) { Sound.play('click'); Game.go(new SelectScene()); }
    else if (hitTest(this.btns.share, x, y)) { Sound.play('click'); this.share(); }
  }
  async share() {
    const r = this.r;
    const msg = `AFTER 6 game day!! — ${this.ch.jp} ${this.ch.en} / SCORE ${fmtNum(r.score)} / GRADE ${r.grade} / 「${r.title}」\n野球は、本気の仕事だ。 BASEBALL IS SERIOUS BUSINESS.`;
    const url = location.href.split('?')[0];
    try {
      const blob = await new Promise((res) => Game.canvas.toBlob(res, 'image/png'));
      const file = blob && new File([blob], 'after6-result.png', { type: 'image/png' });
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: `${msg}\n${url}` });
        return;
      }
      if (navigator.share) { await navigator.share({ title: 'AFTER 6 game day!!', text: msg, url }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${msg}\n${url}`); this.toast = { text: 'COPIED  コピーしました', t: 0 }; }
    catch (e) { this.toast = { text: 'SHARE NOT SUPPORTED', t: 0 }; }
  }
  onKey(k) { if (k === 'Enter' || k === ' ') { if (this.time > 0.8) Game.go(new GameScene(this.r.charId)); } }
}
