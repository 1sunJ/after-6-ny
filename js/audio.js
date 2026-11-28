// ─────────────────────────────────────────────────────────────
//  임시 음원: Web Audio API로 직접 합성 (외부 파일/라이선스 없음)
//  나중에 실제 음원을 쓰려면 Sound.playFile()로 교체하면 됩니다.
// ─────────────────────────────────────────────────────────────

const Sound = (() => {
  let ctx = null, master, bgmBus, sfxBus, noiseBuf;
  let muted = false;
  try { muted = localStorage.getItem('after6-muted') === '1'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.32; bgmBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function tone({ freq, dur = 0.2, type = 'square', vol = 0.3, when = 0, glide = null, attack = 0.005, bus = sfxBus, filter = null }) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter;
      o.connect(f); node = f;
    }
    node.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise({ dur = 0.2, vol = 0.3, when = 0, type = 'bandpass', freq = 1000, q = 1, sweep = null, bus = sfxBus, attack = 0.003 }) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  // ── 효과음 ─────────────────────────────────────
  const sfx = {
    click() { tone({ freq: 880, dur: 0.06, type: 'square', vol: 0.15 }); tone({ freq: 1320, dur: 0.06, type: 'square', vol: 0.1, when: 0.04 }); },
    select() { [72, 76, 79].forEach((n, i) => tone({ freq: midi(n), dur: 0.1, type: 'square', vol: 0.12, when: i * 0.05 })); },
    throw() { noise({ dur: 0.25, vol: 0.25, freq: 600, sweep: 2400, q: 2 }); },
    swing() { noise({ dur: 0.18, vol: 0.35, freq: 1800, sweep: 400, q: 1.5 }); },
    hit() { // カキーン
      noise({ dur: 0.04, vol: 0.9, type: 'highpass', freq: 2000 });
      [2093, 3136, 4186].forEach((f, i) => tone({ freq: f, dur: 0.45 - i * 0.1, type: 'sine', vol: 0.35 / (i + 1) }));
      tone({ freq: 180, dur: 0.12, type: 'triangle', vol: 0.5, glide: 60 });
    },
    homerun() {
      sfx.hit();
      tone({ freq: 90, dur: 0.6, type: 'sine', vol: 0.8, glide: 40, when: 0.02 }); // ドーン
      noise({ dur: 2.2, vol: 0.35, freq: 900, q: 0.6, when: 0.15, attack: 0.4 }); // 함성
      [72, 76, 79, 84].forEach((n, i) => tone({ freq: midi(n), dur: 0.3, type: 'sawtooth', vol: 0.12, when: 0.3 + i * 0.09, filter: 2400 }));
    },
    foul() { noise({ dur: 0.05, vol: 0.5, type: 'highpass', freq: 1500 }); tone({ freq: 1400, dur: 0.15, type: 'sine', vol: 0.15 }); },
    whiff() { // スカッ
      noise({ dur: 0.3, vol: 0.4, freq: 2500, sweep: 300, q: 1 });
      tone({ freq: 300, dur: 0.5, type: 'sawtooth', vol: 0.12, glide: 90, when: 0.1, filter: 900 });
    },
    strike() { tone({ freq: 220, dur: 0.35, type: 'square', vol: 0.18, filter: 1200 }); tone({ freq: 165, dur: 0.45, type: 'square', vol: 0.18, when: 0.18, filter: 1200 }); },
    tick() { tone({ freq: 2200, dur: 0.03, type: 'square', vol: 0.08 }); },
    chime() { [76, 72, 74, 67].forEach((n, i) => tone({ freq: midi(n), dur: 0.5, type: 'sine', vol: 0.25, when: i * 0.32 })); },
    cutin() {
      noise({ dur: 0.5, vol: 0.4, freq: 300, sweep: 5000, q: 1 });
      tone({ freq: 55, dur: 1.8, type: 'sine', vol: 0.9, when: 0.35 });          // 징
      tone({ freq: 110, dur: 1.4, type: 'triangle', vol: 0.3, when: 0.35 });
      noise({ dur: 1.4, vol: 0.2, freq: 400, q: 3, when: 0.35 });
      [60, 63, 67, 72].forEach((n, i) => tone({ freq: midi(n), dur: 0.6, type: 'sawtooth', vol: 0.12, when: 0.9 + i * 0.07, filter: 2000 }));
    },
    gaugeFull() { [79, 84, 91].forEach((n, i) => tone({ freq: midi(n), dur: 0.12, type: 'square', vol: 0.12, when: i * 0.06 })); },
    fanfare() {
      const seq = [[67, 0, 0.15], [67, 0.15, 0.15], [67, 0.3, 0.15], [72, 0.45, 0.6], [76, 1.05, 0.2], [79, 1.25, 0.9]];
      seq.forEach(([n, w, d]) => { tone({ freq: midi(n), dur: d + 0.1, type: 'sawtooth', vol: 0.18, when: w, filter: 2600 }); tone({ freq: midi(n - 12), dur: d + 0.1, type: 'square', vol: 0.08, when: w }); });
      noise({ dur: 2.5, vol: 0.25, freq: 900, q: 0.6, attack: 0.3 });
    },
    sad() { // 뿌-뿌-뿌-뿌우우
      [[63, 0, 0.35], [62, 0.4, 0.35], [61, 0.8, 0.35], [60, 1.2, 1.2]].forEach(([n, w, d]) =>
        tone({ freq: midi(n - 12), dur: d, type: 'sawtooth', vol: 0.22, when: w, filter: 700, glide: w > 1 ? midi(n - 13) : null }));
    },
  };

  // ── BGM (오리지널 쇼와풍 응원가 루프) ──────────
  // 8분음표 32스텝 = 4마디, 코드 C-F-G-C
  const SONG = {
    melody: [72, 76, 79, 76, 84, null, 79, null, 77, 76, 74, 72, 74, null, null, null,
      72, 76, 79, 76, 84, null, 86, 84, 83, 79, 81, 83, 84, null, null, null],
    chords: [48, 53, 55, 48],
  };
  const MINOR = { 76: 75, 81: 80, 83: 82, 88: 87, 64: 63 };
  let bgm = null;

  function startBgm(mode = 'title') {
    if (!ctx) return;
    if (bgm && bgm.mode === mode) return;
    stopBgm();
    const tempo = { title: 128, game: 150, overtime: 168 }[mode] || 140;
    const minor = mode === 'overtime';
    const step = 60 / tempo / 2;
    bgm = { mode, next: ctx.currentTime + 0.1, i: 0, timer: null };
    const b = bgm;
    b.timer = setInterval(() => {
      while (b.next < ctx.currentTime + 0.2) {
        const i = b.i % 32, when = b.next - ctx.currentTime;
        let m = SONG.melody[i];
        if (m != null && minor) m = MINOR[m] || m;
        if (m != null && mode !== 'title') tone({ freq: midi(m), dur: step * 1.6, type: 'sawtooth', vol: 0.16, when, filter: 2200, bus: bgmBus });
        if (m != null && mode === 'title' && i % 2 === 0) tone({ freq: midi(m), dur: step * 1.8, type: 'triangle', vol: 0.2, when, bus: bgmBus });
        const root = SONG.chords[Math.floor(i / 8)];
        const bass = (i % 2 === 0) ? root - 12 : root - 5;
        tone({ freq: midi(bass), dur: step * 0.9, type: 'triangle', vol: 0.35, when, bus: bgmBus });
        if (i % 4 === 0) tone({ freq: 140, dur: 0.12, type: 'sine', vol: 0.6, when, glide: 45, bus: bgmBus }); // kick
        if (i % 8 === 4) noise({ dur: 0.14, vol: 0.28, freq: 1800, q: 0.8, when, bus: bgmBus });            // snare
        if (mode !== 'title') noise({ dur: 0.03, vol: 0.08, type: 'highpass', freq: 7000, when, bus: bgmBus }); // hat
        b.next += step; b.i++;
      }
    }, 25);
  }

  function stopBgm() { if (bgm) { clearInterval(bgm.timer); bgm = null; } }

  function setMuted(v) {
    muted = v;
    try { localStorage.setItem('after6-muted', v ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.02);
  }

  return {
    init, sfx, startBgm, stopBgm,
    play(name) { if (sfx[name]) sfx[name](); },
    get muted() { return muted; },
    toggleMute() { setMuted(!muted); },
  };
})();
