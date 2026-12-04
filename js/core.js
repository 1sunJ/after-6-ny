/* 공통 도구: 화면 배율, 루프, 입력, 이미지, 종이인형(Doll), 전환 효과 */

const W = 1920, H = 1080;
const $stage = document.getElementById('stage');
const Q = new URLSearchParams(location.search);
const AUTO = Q.get('auto') === '1';

/* ---------- 화면 배율 (16:9 고정, 남는 곳은 레터박스) ---------- */
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  $stage.style.transform = `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit); fit();

/* ---------- DOM 도구 ---------- */
function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
const wait = (ms) => run((t) => t * 1000 >= ms); // 일시정지(편집 모드) 동안은 시간이 멈춘다
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/* ---------- 게임 시계 (편집 모드에서 일시정지) ---------- */
const Clock = {
  paused: false, acc: 0, pausedAt: 0,
  now() { return (this.paused ? this.pausedAt : performance.now()) - this.acc; },
  pause() { if (!this.paused) { this.paused = true; this.pausedAt = performance.now(); $stage.classList.add('paused'); } },
  resume() { if (this.paused) { this.acc += performance.now() - this.pausedAt; this.paused = false; $stage.classList.remove('paused'); } },
};

/* ---------- 프레임 루프 ---------- */
const Loop = {
  fns: new Set(),
  t: performance.now(),
  frame(ts) {
    const dt = Math.min(0.05, (ts - Loop.t) / 1000);
    Loop.t = ts;
    if (!Clock.paused) for (const f of [...Loop.fns]) f(dt, Clock.now() / 1000);
    requestAnimationFrame(Loop.frame);
  },
};
requestAnimationFrame(Loop.frame);
function onFrame(fn) { Loop.fns.add(fn); return () => Loop.fns.delete(fn); }

/* 경과 시간 기반 업데이트. fn(t, dt) 가 true 를 돌려주면 끝 */
function run(fn) {
  return new Promise((resolve) => {
    const t0 = Clock.now();
    const off = onFrame((dt) => {
      const t = (Clock.now() - t0) / 1000;
      if (fn(t, dt)) { off(); resolve(t); }
    });
  });
}
/* 0→1 트윈 */
function tween(ms, fn, e = ease.out) {
  return run((t) => { const k = clamp((t * 1000) / ms, 0, 1); fn(e(k), k); return k >= 1; });
}

/* ---------- 입력 (스페이스 / 엔터 / 클릭 / 터치) ---------- */
const Input = {
  handlers: [],
  on(fn) { this.handlers.push(fn); return () => { this.handlers = this.handlers.filter((h) => h !== fn); }; },
  press(src) {
    Audio_.init();
    const h = this.handlers[this.handlers.length - 1];
    if (h) h(src);
  },
  navHandlers: [],
};
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); Input.press('key'); }
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    Audio_.init();
    const h = Input.navHandlers[Input.navHandlers.length - 1];
    if (h) h(e.code === 'ArrowLeft' ? -1 : 1);
  } else if (e.code === 'Escape') { location.href = location.pathname; }
});
$stage.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-nav]')) return; Input.press('pointer'); });
function waitPress() { return new Promise((r) => { const off = Input.on(() => { off(); r(); }); }); }

/* ---------- 이미지 미리 불러오기 ---------- */
const IMG = {};
function preload(list, onProgress) {
  let done = 0;
  return Promise.all(list.map((src) => new Promise((r) => {
    const im = new Image();
    im.onload = im.onerror = () => { IMG[src] = im; done++; onProgress && onProgress(done / list.length); r(); };
    im.src = src;
  })));
}
const charSrc = (cid, pose) => `assets/chars/${cid}/${pose}.png`;
const photo = (n) => `assets/photo/${n}.jpg`;

/* ---------- 종이인형: 실사 컷아웃을 일부러 뻣뻣하게 움직인다 ---------- */
class Doll {
  constructor(parent, cid, { h = 760, x = 0, y = 1000, pose = 'idle', shadow = true, z } = {}) {
    this.cid = cid; this.baseH = h; this.x = x; this.y = y;
    this.rot = 0; this.sc = 1; this.flip = 1; this.dy = 0;
    if (shadow) { this.sh = el('div', 'shadow', parent); }
    this.root = el('div', 'doll', parent);
    if (z != null) { this.root.style.zIndex = z; if (this.sh) this.sh.style.zIndex = z - 1; }
    this.img = el('img', '', this.root);
    this.img.draggable = false;
    this.pose(pose);
    this.draw();
  }
  pose(p) {
    this.p = p;
    const src = charSrc(this.cid, p), idle = IMG[charSrc(this.cid, 'idle')], im = IMG[src];
    const rel = im && idle && idle.naturalHeight ? im.naturalHeight / idle.naturalHeight : 1;
    this.img.src = src;
    this.img.style.height = `${this.baseH * rel}px`;
    return this;
  }
  draw() {
    this.root.style.transform = `translate(${this.x}px, ${this.y + this.dy}px) rotate(${this.rot}deg) scale(${this.sc * this.flip}, ${this.sc})`;
    if (this.sh) {
      const lift = clamp(-this.dy / 300, 0, 0.7);
      const w = this.baseH * 0.42 * this.sc * (1 - lift * 0.5);
      this.sh.style.transform = `translate(${this.x - w / 2}px, ${this.y - 16}px)`;
      this.sh.style.width = `${w}px`;
      this.sh.style.opacity = 1 - lift;
    }
  }
  remove() { this.root.remove(); this.sh && this.sh.remove(); }
}

/* 종이인형 걷기: 프레임을 뚝뚝 끊어서 흔든다 (일부러 싸 보이게) */
function hop(doll, t, rate = 9, amp = 16, tilt = 5) {
  const f = Math.floor(t * rate) % 2;
  doll.dy = f ? -amp : 0;
  doll.rot = (f ? -tilt : tilt * 0.4) * doll.flip;
}

/* ---------- 화면 흔들기 / 플래시 ---------- */
function shake(power = 18, ms = 320) {
  return tween(ms, (k) => {
    const p = power * (1 - k);
    $stage.style.translate = `${(Math.random() * 2 - 1) * p}px ${(Math.random() * 2 - 1) * p}px`;
  }, (x) => x).then(() => { $stage.style.translate = ''; });
}
function flash(color = '#fff', ms = 260) {
  const f = el('div', 'flash', $stage);
  f.style.background = color;
  return tween(ms, (k) => { f.style.opacity = 1 - k; }).then(() => f.remove());
}

/* ---------- 브랜드 서체(Altotype) 글자 ----------
   포스터 초록 띠의 a f t e r s i x 와 눈금 숫자를 오려낸 이미지(assets/brand/glyph/)로 쓴다.
   웹 폰트로 쓸 수 없는 서체라서. 글자 높이 = 1em */
const GLYPH = { a: .833, f: .367, t: .333, e: .833, r: .367, s: .733, i: .2, x: .9,
  0: .96, 1: .458, 2: .917, 3: .8, 4: .88, 5: .88, 6: .958, 7: .833, 8: .92, 9: .92 };
function glyphs(str) {
  return String(str).split('').map((c) => (GLYPH[c] != null
    ? `<img class="gl" src="assets/brand/glyph/${c}.png" alt="${c}" style="width:${GLYPH[c]}em">`
    : c)).join('');
}

/* ---------- 씬 ---------- */
function scene(cls) { return el('div', `scene ${cls || ''}`, $stage); }

/* 초록 패널이 화면을 쓸고 지나가는 전환. 가운데에서 mid() 실행 */
async function wipe(mid, color = 'var(--green)') {
  const p = el('div', 'wipe', $stage);
  p.style.background = color;
  el('div', 'wipe-band', p, 'aftersix'.split('').map((c) => `<span>${glyphs(c)}</span>`).join(''));
  Sfx.wipe();
  await tween(300, (k) => { p.style.transform = `translateX(${(1 - k) * -100}%)`; }, ease.inOut);
  if (mid) await mid();
  await nextFrame();
  await tween(300, (k) => { p.style.transform = `translateX(${k * 100}%)`; }, ease.inOut);
  p.remove();
}
