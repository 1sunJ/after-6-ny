// ─────────────────────────────────────────────────────────────
//  엔진: 캔버스 스케일링 / 메인 루프 / 입력
// ─────────────────────────────────────────────────────────────

// 게임 시계 (테스트용 빨리감기를 위해 performance.now()를 감쌈)
const Clock = { offset: 0, now() { return performance.now() + this.offset; } };

const Game = {
  canvas: null, g: null, scene: null, scale: 1,

  go(scene) { this.scene = scene; },

  resize() {
    const c = this.canvas;
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / W, vh / H);
    const cssW = Math.floor(W * s), cssH = Math.floor(H * s);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.style.width = cssW + 'px'; c.style.height = cssH + 'px';
    c.width = Math.round(cssW * dpr); c.height = Math.round(cssH * dpr);
    this.scale = (cssW * dpr) / W;
  },

  toLogical(e) {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  },

  frame(ts) {
    const dt = Math.min(0.05, (ts - (this.last || ts)) / 1000);
    this.last = ts;
    const s = this.scene;
    if (s) {
      s.update(dt);
      const g = this.g;
      g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      g.clearRect(0, 0, W, H);
      try { s.draw(g); } catch (err) { console.error(err); showError(err); }
    }
    requestAnimationFrame((t) => this.frame(t));
  },
};

function showError(err) {
  if (showError.shown) return; showError.shown = true;
  const d = document.createElement('pre');
  d.className = 'err'; d.textContent = String(err && err.stack || err);
  document.body.appendChild(d);
}
window.addEventListener('error', (e) => showError(e.error || e.message));

async function boot() {
  const c = document.getElementById('game');
  Game.canvas = c; Game.g = c.getContext('2d');
  Game.resize();
  window.addEventListener('resize', () => Game.resize());

  const loading = new LoadingScene();
  Game.go(loading);
  requestAnimationFrame((t) => Game.frame(t));

  // 입력
  c.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.init();
    const [x, y] = Game.toLogical(e);
    if (Game.scene && Game.scene.onTap) Game.scene.onTap(x, y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    Sound.init();
    if (e.key === 'm' || e.key === 'M') { Sound.toggleMute(); return; }
    if (e.key === ' ') e.preventDefault();
    if (Game.scene && Game.scene.onKey) Game.scene.onKey(e.key);
    else if ((e.key === ' ' || e.key === 'Enter') && Game.scene && Game.scene.onTap) Game.scene.onTap(-1, -1);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.stopBgm(); });

  // 폰트 미리 불러오기 (게임 내 문자열 기준 서브셋)
  const sample = JSON.stringify([CHARACTERS, PITCHES, COMMENTARY, ENDINGS, SLIDES, JUDGE, STAT_LABELS, PITCHER]) +
    '0123456789:,!?…/%+-・「」。、業務時間実績残業実況必殺技球種投手係長出勤する試合開始先発メンバー本日の出場選手を選択選んでください成績人事部評価称号職種退勤時刻目標本塁打安打最大連続早退野球は本気の仕事だ時以降に会いましょうリングに重なった瞬間にタップもう一度選手交代共有するノルマ達成コピーしました伝説定時退社王妖精明け帰宅者コンボ型人材化身燃え尽き職人社内ホームラン';
  const fontLoads = [500, 700, 900].map((w) => document.fonts.load(`${w} 40px ${FONT.jp}`, sample).catch(() => {}));
  for (const w of [500, 600, 700, 800]) fontLoads.push(document.fonts.load(`${w} 40px ${FONT.en}`, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?&-—').catch(() => {}));
  const fontsReady = Promise.race([Promise.all(fontLoads), new Promise((r) => setTimeout(r, 4000))]);

  try {
    await loadAssets((p) => { loading.p = p * 0.9; });
  } catch (err) { showError(err); return; }
  await fontsReady;
  loading.p = 1;

  // 디버그/테스트용: ?scene=select | ?scene=game&char=bujang&auto=1 | ?scene=result
  const q = new URLSearchParams(location.search);
  const scene = q.get('scene');
  if (q.get('quota')) BALANCE.quota = +q.get('quota');
  const charId = CHARACTERS.some((ch) => ch.id === q.get('char')) ? q.get('char') : 'bujang';
  if (scene === 'select') Game.go(new SelectScene());
  else if (scene === 'game') {
    Game.go(new GameScene(charId, { auto: +q.get('auto') || 0 }));
    if (q.get('gauge')) Game.scene.gauge = +q.get('gauge');
  }
  else if (scene === 'result') Game.go(new ResultScene({ charId, ending: q.get('ending') || 'kaltoe', score: 4820, homeruns: 4, hits: 7, maxCombo: 5, misses: 2, specials: 1, leaveAt: 18 * 60, grade: 'A', title: '定時退社の妖精' }));
  else Game.go(new TitleScene());

  // 테스트용 빨리감기: ?ff=초
  const ff = +q.get('ff') || 0;
  for (let i = 0; i < ff * 60; i++) { Clock.offset += 1000 / 60; Game.scene.update(1 / 60); }
}

boot();
