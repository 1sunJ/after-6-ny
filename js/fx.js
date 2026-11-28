// ─────────────────────────────────────────────────────────────
//  그리기 도우미 + 연출 이펙트
//  톤: 깔끔한 화이트 스튜디오 + 블루 타이포 + 네온 그린 포인트
// ─────────────────────────────────────────────────────────────

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function setFont(g, o) {
  g.font = `${o.weight || 700} ${o.size || 32}px ${o.font || FONT.jp}`;
}

function measure(g, str, o) { g.save(); setFont(g, o); if (o.letter) g.letterSpacing = o.letter + 'px'; const m = g.measureText(str).width; g.restore(); return m; }

// 텍스트 (자동 축소 maxW)
function text(g, str, x, y, o = {}) {
  const size = o.size || 32;
  g.save();
  setFont(g, o);
  g.textAlign = o.align || 'center';
  g.textBaseline = o.baseline || 'middle';
  if (o.letter) g.letterSpacing = o.letter + 'px';
  if (o.maxW) {
    const m = g.measureText(str).width;
    if (m > o.maxW) setFont(g, { ...o, size: size * o.maxW / m });
  }
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  if (o.skew) g.transform(1, 0, o.skew, 1, 0, 0);
  if (o.scale) g.scale(o.scale, o.scale);
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  if (o.stroke) {
    g.lineJoin = 'round'; g.lineWidth = o.strokeW || 8; g.strokeStyle = o.stroke;
    g.strokeText(str, 0, 0);
  }
  g.fillStyle = o.color || BRAND.ink;
  g.fillText(str, 0, 0);
  g.restore();
}

// 네온 그린 박스 위 블루 텍스트 (스토리보드 '退勤。試合開始。!!' 스타일)
function highlight(g, str, x, y, o = {}) {
  const size = o.size || 40;
  const padX = o.padX ?? size * 0.35, padY = o.padY ?? size * 0.18;
  let w = measure(g, str, { ...o, size });
  let s = size;
  if (o.maxW && w + padX * 2 > o.maxW) { s = size * (o.maxW - padX * 2) / w; w = o.maxW - padX * 2; }
  const h = s * 1.25 + padY * 2;
  const align = o.align || 'center';
  const bx = align === 'left' ? x : align === 'right' ? x - w - padX * 2 : x - w / 2 - padX;
  g.save();
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  g.fillStyle = o.bg || BRAND.green;
  g.fillRect(bx, y - h / 2, w + padX * 2, h);
  g.restore();
  text(g, str, bx + padX + w / 2, y + s * 0.04, { ...o, size: s, align: 'center', color: o.color || BRAND.blue, maxW: null });
  return { x: bx, y: y - h / 2, w: w + padX * 2, h };
}

// 버튼: 'fill' | 'line' | 'green'
function button(g, label, x, y, w, h, o = {}) {
  const kind = o.kind || 'fill';
  const pressed = o.pressed;
  g.save();
  if (o.alpha != null) g.globalAlpha = o.alpha;
  rr(g, x, y, w, h, h / 2);
  if (kind === 'fill') { g.fillStyle = o.bg || BRAND.blue; g.fill(); }
  else if (kind === 'green') { g.fillStyle = BRAND.green; g.fill(); }
  else { g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = BRAND.ink; g.stroke(); }
  g.restore();
  const color = kind === 'fill' ? '#fff' : kind === 'green' ? BRAND.blue : BRAND.ink;
  if (o.sub) {
    text(g, label, x + w / 2, y + h / 2 - h * 0.13, { size: o.size || 32, font: o.font || FONT.en, weight: 700, color, maxW: w - 40, alpha: o.alpha, letter: o.letter });
    text(g, o.sub, x + w / 2, y + h / 2 + h * 0.22, { size: o.subSize || 20, font: FONT.jp, weight: 500, color, alpha: (o.alpha ?? 1) * 0.85, maxW: w - 40 });
  } else {
    text(g, label, x + w / 2, y + h / 2 + 1, { size: o.size || 32, font: o.font || FONT.en, weight: 700, color, maxW: w - 40, alpha: o.alpha, letter: o.letter });
  }
  return { x, y, w, h };
}

const hitTest = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

// 스튜디오 배경 (블루그레이 그라디언트 + 바닥 그림자)
function studio(g, x = 0, y = 0, w = W, h = H, horizon = 0.55) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, '#F6F8FC');
  gr.addColorStop(horizon, BRAND.studio);
  gr.addColorStop(1, BRAND.studio2);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}

// 얇은 집중선 (절제된 버전)
function speedLines(g, cx, cy, o = {}) {
  const n = o.count || 46;
  const inner = o.inner || 240;
  g.save();
  g.strokeStyle = o.color || 'rgba(0,101,247,0.22)';
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = inner + rand(0, 80);
    g.lineWidth = rand(1, 3.5);
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * 1400, cy + Math.sin(a) * 1400);
    g.stroke();
  }
  g.restore();
}

// 야구공 (파란 실밥)
function drawBall(g, x, y, r, rot = 0) {
  g.save();
  g.translate(x, y); g.rotate(rot);
  const grd = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#dfe6f1');
  g.fillStyle = grd;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = BRAND.blue; g.lineWidth = Math.max(1.2, r * 0.1);
  g.setLineDash([r * 0.16, r * 0.14]);
  g.beginPath(); g.arc(-r * 1.25, 0, r * 0.95, -0.75, 0.75); g.stroke();
  g.beginPath(); g.arc(r * 1.25, 0, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); g.stroke();
  g.setLineDash([]);
  g.restore();
}

// 탑뷰 커피컵 (스토리보드 02 책상 위 컵)
function drawCup(g, x, y, r, full) {
  g.save();
  if (full) {
    g.fillStyle = 'rgba(30,37,43,0.12)';
    g.beginPath(); g.arc(x + 2, y + 3, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#23292e';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#4a545c'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, r * 0.72, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#0d1114';
    g.beginPath(); g.ellipse(x + r * 0.35, y - r * 0.35, r * 0.2, r * 0.12, -0.8, 0, Math.PI * 2); g.fill();
  } else {
    g.strokeStyle = BRAND.line; g.lineWidth = 3; g.setLineDash([4, 4]);
    g.beginPath(); g.arc(x, y, r - 1, 0, Math.PI * 2); g.stroke();
  }
  g.restore();
}

// 아날로그 벽시계 (스토리보드 11, 23)
function drawClock(g, x, y, r, minutes, o = {}) {
  g.save(); g.translate(x, y);
  // 그림자 + 테두리
  g.fillStyle = 'rgba(30,37,43,0.10)'; g.beginPath(); g.arc(r * 0.06, r * 0.1, r * 1.02, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5b646c'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 0.88, 0, Math.PI * 2); g.fill();
  // 눈금
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2;
    const big = i % 5 === 0;
    const r1 = r * 0.8, r0 = big ? r * 0.64 : r * 0.72;
    g.strokeStyle = i === 30 ? BRAND.orange : (big ? BRAND.blue : 'rgba(0,101,247,0.35)');
    g.lineWidth = big ? Math.max(2, r * 0.06) : Math.max(1, r * 0.02);
    if (!big && r < 40) continue;
    g.beginPath(); g.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); g.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1); g.stroke();
  }
  // 바늘
  const h = (minutes / 60) % 12, m = minutes % 60;
  const ha = h / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
  g.lineCap = 'round'; g.strokeStyle = BRAND.ink;
  g.lineWidth = Math.max(3, r * 0.08);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(ha) * r * 0.42, -Math.cos(ha) * r * 0.42); g.stroke();
  g.lineWidth = Math.max(2, r * 0.05);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(ma) * r * 0.66, -Math.cos(ma) * r * 0.66); g.stroke();
  g.fillStyle = BRAND.ink; g.beginPath(); g.arc(0, 0, Math.max(3, r * 0.06), 0, Math.PI * 2); g.fill();
  g.restore();
}

// 프레임 모서리 마커 (스토리보드 03의 그린 프레임)
function frameMarks(g, x, y, w, h, o = {}) {
  const c = o.color || BRAND.green, lw = o.lw || 8, sq = o.sq || 16;
  g.save();
  g.strokeStyle = c; g.lineWidth = lw;
  g.strokeRect(x, y, w, h);
  g.fillStyle = '#fff'; g.strokeStyle = c; g.lineWidth = 2;
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    g.fillRect(cx - sq / 2, cy - sq / 2, sq, sq);
  }
  g.restore();
}

// 도장 (한코)
function stamp(g, label, x, y, r, color, rot = -0.25, alpha = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= alpha;
  g.strokeStyle = color; g.lineWidth = r * 0.08;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  g.lineWidth = r * 0.03;
  g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.stroke();
  g.restore();
  const chars = [...label];
  const s = r * (chars.length > 2 ? 0.5 : 0.62);
  chars.forEach((ch, i) => {
    const dy = (i - (chars.length - 1) / 2) * s * 1.02;
    text(g, ch, x - Math.sin(rot) * dy, y + Math.cos(rot) * dy, { size: s, weight: 900, color, rot, alpha });
  });
}

// ── 이펙트 매니저 ─────────────────────────────
class FX {
  constructor() { this.list = []; this.shake = 0; this.flash = 0; this.flashColor = '#fff'; this.lines = 0; this.linesColor = null; this.linesCenter = [W / 2, H / 2]; }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 60);
    this.flash = Math.max(0, this.flash - dt * 3.5);
    this.lines = Math.max(0, this.lines - dt);
    for (const e of this.list) { e.t += dt; if (e.update && e.t >= 0) e.update(e, dt); }
    this.list = this.list.filter((e) => e.t < e.life);
  }

  offset() { return this.shake > 0 ? [rand(-this.shake, this.shake), rand(-this.shake, this.shake)] : [0, 0]; }

  drawUnder(g) {
    if (this.lines > 0) speedLines(g, this.linesCenter[0], this.linesCenter[1], { color: this.linesColor, inner: 200 });
  }

  draw(g) {
    for (const e of this.list) { if (e.t >= 0) e.draw(g, e, e.t / e.life); }
    if (this.flash > 0) { g.save(); g.globalAlpha = clamp(this.flash, 0, 1); g.fillStyle = this.flashColor; g.fillRect(-50, -50, W + 100, H + 100); g.restore(); }
  }

  burst(o) {
    if (o.shake) this.shake = o.shake;
    if (o.flash) { this.flash = o.flash; this.flashColor = o.flashColor || '#fff'; }
    if (o.lines) { this.lines = o.lines; this.linesColor = o.linesColor; this.linesCenter = o.center || [W / 2, H / 2]; }
  }

  // 의성어 (カキーン!!) — 블루 + 흰 외곽선, 살짝 기울임
  sfxText(str, x, y, o = {}) {
    this.list.push({
      t: -(o.delay || 0), life: o.life || 0.9,
      draw: (g, e, p) => {
        const s = p < 0.15 ? easeOutBack(p / 0.15) : 1 + (p - 0.15) * 0.06;
        const a = p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
        text(g, str, x, y - p * (o.rise || 20), {
          size: o.size || 96, weight: 900, color: o.color || BRAND.blue, stroke: o.stroke || '#fff',
          strokeW: o.strokeW || 12, rot: o.rot ?? -0.08, skew: -0.12, scale: s, alpha: a, maxW: o.maxW || 660,
          font: o.font,
        });
      },
    });
  }

  // 하이라이트 라벨 등장
  label(str, x, y, o = {}) {
    this.list.push({
      t: -(o.delay || 0), life: o.life || 1.2,
      draw: (g, e, p) => {
        const a = p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1;
        const k = easeOutCubic(clamp(p / 0.12, 0, 1));
        highlight(g, str, x, y + (1 - k) * 20, { size: o.size || 40, weight: 900, alpha: a * k, bg: o.bg, color: o.color, maxW: o.maxW || 640 });
      },
    });
  }

  popup(str, x, y, color = BRAND.blue) {
    this.list.push({
      t: 0, life: 1.1,
      draw: (g, e, p) => text(g, str, x, y - easeOutCubic(p) * 80, { size: 48, font: FONT.en, weight: 800, color, stroke: '#fff', strokeW: 8, alpha: p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1 }),
    });
  }

  // 흩날리는 서류 (스토리보드 08)
  papers(x, y, n = 10, power = 1) {
    for (let i = 0; i < n; i++) {
      const pp = { x, y, vx: rand(-420, 420) * power, vy: rand(-700, -250) * power, r: rand(0, 6), vr: rand(-8, 8), w: rand(36, 54), flip: rand(0, 6) };
      this.list.push({
        t: 0, life: rand(1.2, 1.9),
        update: (e, dt) => { pp.vy += 900 * dt; pp.vx *= 0.985; pp.x += pp.vx * dt; pp.y += pp.vy * dt; pp.r += pp.vr * dt; pp.flip += dt * 9; },
        draw: (g, e, p) => {
          g.save(); g.translate(pp.x, pp.y); g.rotate(pp.r); g.scale(Math.cos(pp.flip), 1);
          g.globalAlpha = p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1;
          const w = pp.w, h = w * 1.35;
          g.fillStyle = 'rgba(30,37,43,0.12)'; g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
          g.fillStyle = '#fff'; g.fillRect(-w / 2, -h / 2, w, h);
          g.fillStyle = 'rgba(51,62,70,0.35)';
          for (let k = 0; k < 5; k++) g.fillRect(-w / 2 + 6, -h / 2 + 8 + k * 9, w - 12 - (k % 2) * 10, 2.5);
          g.restore();
        },
      });
    }
  }

  twinkle(x, y) {
    this.list.push({
      t: 0, life: 0.9,
      draw: (g, e, p) => {
        const s = Math.sin(p * Math.PI) * 36;
        g.save(); g.translate(x, y); g.rotate(p * 2); g.fillStyle = BRAND.blue;
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * 0.22 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.closePath(); g.fill(); g.restore();
      },
    });
  }
}
