/* 사운드: 외부 음원 없이 Web Audio로 합성.
   나중에 진짜 음원을 쓰려면 Sfx.* 안에서 파일을 재생하도록 바꾸면 된다. */

const Audio_ = (() => {
  let ctx = null, master = null, bgmBus = null, sfxBus = null, noiseBuf = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.32; bgmBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const now = () => ctx.currentTime;

  function env(g, t, a, peak, dec, sus = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + dec);
  }

  function tone({ type = 'sine', f = 440, f2 = null, t = null, a = 0.005, d = 0.2, v = 0.3, bus = null, lp = null }) {
    if (!ctx) return;
    t = t ?? now(); bus = bus || sfxBus;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    let last = o;
    if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); last = fl; }
    last.connect(g); g.connect(bus);
    env(g, t, a, v, d);
    o.start(t); o.stop(t + a + d + 0.05);
  }

  function noise({ t = null, a = 0.002, d = 0.1, v = 0.3, type = 'bandpass', f = 2000, q = 1, f2 = null, bus = null }) {
    if (!ctx) return;
    t = t ?? now(); bus = bus || sfxBus;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    const g = ctx.createGain();
    s.connect(fl); fl.connect(g); g.connect(bus);
    env(g, t, a, v, d);
    s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05);
  }

  /* ---------- BGM: 짧은 루프 스텝 시퀀서 ---------- */
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // 코드: Am7 – Fmaj7 – C – G (사무실 펑크 느낌)
  const PROG = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]];
  const BASS = [45, 41, 36, 43];
  let bpm = 124, playing = false, step = 0, nextT = 0, timer = null, mode = 'groove';

  function scheduleStep(s, t) {
    const bar = Math.floor(s / 16) % 4, i = s % 16;
    const spb = 60 / bpm / 4;
    if (mode === 'tension') {
      if (i === 0 || i === 3) tone({ f: 62, f2: 40, t, d: 0.22, v: i === 0 ? 0.9 : 0.6, bus: bgmBus });
      if (i === 0 && bar % 2 === 0) tone({ type: 'sine', f: N(81), t, a: 0.6, d: 1.6, v: 0.05, bus: bgmBus });
      return;
    }
    // kick
    if (i % 4 === 0) tone({ f: 130, f2: 42, t, d: 0.18, v: 0.95, bus: bgmBus });
    // clap
    if (i === 4 || i === 12) noise({ t, d: 0.12, v: 0.35, f: 1400, q: 0.8, bus: bgmBus });
    // hat
    if (i % 2 === 0) noise({ t, d: i % 4 === 2 ? 0.06 : 0.025, v: i % 4 === 2 ? 0.16 : 0.08, type: 'highpass', f: 8000, bus: bgmBus });
    // bass
    if ([0, 3, 6, 10, 11, 14].includes(i)) {
      const oct = i === 11 ? 12 : 0;
      tone({ type: 'sawtooth', f: N(BASS[bar] + oct), t, a: 0.004, d: spb * 1.6, v: 0.22, lp: 520, bus: bgmBus });
    }
    // 오프비트 코드 스탭
    if (i === 2 || i === 6 || i === 10 || i === 14) {
      for (const m of PROG[bar]) tone({ type: 'square', f: N(m + 12), t, a: 0.003, d: 0.09, v: 0.028, lp: 2400, bus: bgmBus });
    }
    // 마림바 같은 장식
    if (i === 15 && bar === 3) {
      [79, 76, 74].forEach((m, k) => tone({ type: 'sine', f: N(m), t: t + k * spb * 0.5, d: 0.18, v: 0.08, bus: bgmBus }));
    }
  }

  function tick() {
    while (nextT < now() + 0.12) {
      scheduleStep(step, nextT);
      nextT += 60 / bpm / 4;
      step++;
    }
  }

  function bgm(on, opts = {}) {
    if (!ctx) return;
    if (opts.bpm) bpm = opts.bpm;
    if (opts.mode) mode = opts.mode;
    if (on && !playing) {
      playing = true; step = 0; nextT = now() + 0.05;
      bgmBus.gain.cancelScheduledValues(now());
      bgmBus.gain.setValueAtTime(0.32, now());
      timer = setInterval(tick, 25);
    } else if (!on && playing) {
      playing = false; clearInterval(timer);
    }
  }
  function duck(level = 0.12, ms = 400) {
    if (!ctx) return;
    bgmBus.gain.setTargetAtTime(level, now(), 0.05);
    if (ms) bgmBus.gain.setTargetAtTime(0.32, now() + ms / 1000, 0.15);
  }

  return { init, tone, noise, bgm, duck, N, get ctx() { return ctx; } };
})();

const Sfx = {
  press() { Audio_.tone({ type: 'triangle', f: 880, f2: 660, d: 0.06, v: 0.12 }); },
  whoosh() { Audio_.noise({ d: 0.28, v: 0.3, f: 600, f2: 3200, q: 0.7 }); },
  wipe() { Audio_.noise({ d: 0.32, v: 0.22, f: 3000, f2: 500, q: 0.6 }); },
  ding() {
    if (!Audio_.ctx) return;
    const t = Audio_.ctx.currentTime;
    Audio_.tone({ f: Audio_.N(88), t, d: 1.2, v: 0.22 });
    Audio_.tone({ f: Audio_.N(84), t: t + 0.32, d: 1.4, v: 0.22 });
  },
  crack() {
    Audio_.noise({ d: 0.07, v: 0.9, type: 'highpass', f: 1800 });
    Audio_.tone({ type: 'square', f: 1900, f2: 400, d: 0.05, v: 0.2 });
    Audio_.tone({ f: 180, f2: 60, d: 0.12, v: 0.6 });
  },
  bigCrack() {
    Sfx.crack();
    Audio_.noise({ d: 0.6, v: 0.5, type: 'lowpass', f: 900 });
    Audio_.tone({ f: 90, f2: 30, d: 0.5, v: 0.8 });
  },
  slap() { Audio_.noise({ d: 0.09, v: 0.6, f: 900, q: 1.2 }); },
  stamp() {
    Audio_.tone({ f: 150, f2: 55, d: 0.16, v: 0.9 });
    Audio_.noise({ d: 0.05, v: 0.5, type: 'lowpass', f: 1200 });
  },
  ok() {
    if (!Audio_.ctx) return;
    const t = Audio_.ctx.currentTime;
    [76, 79, 84].forEach((m, i) => Audio_.tone({ type: 'triangle', f: Audio_.N(m), t: t + i * 0.07, d: 0.3, v: 0.16 }));
  },
  ng() {
    if (!Audio_.ctx) return;
    const t = Audio_.ctx.currentTime;
    Audio_.tone({ type: 'square', f: 196, t, d: 0.18, v: 0.1, lp: 1200 });
    Audio_.tone({ type: 'square', f: 147, t: t + 0.16, d: 0.32, v: 0.1, lp: 1200 });
  },
  tick() { Audio_.noise({ d: 0.02, v: 0.35, type: 'highpass', f: 5000 }); Audio_.tone({ f: 2400, d: 0.02, v: 0.05 }); },
  beep(hi) { Audio_.tone({ type: 'sine', f: hi ? 1760 : 880, d: hi ? 0.5 : 0.12, v: 0.2 }); },
  ping() {
    if (!Audio_.ctx) return;
    const t = Audio_.ctx.currentTime;
    Audio_.tone({ f: 1320, t, d: 0.12, v: 0.14 });
    Audio_.tone({ f: 1760, t: t + 0.08, d: 0.2, v: 0.12 });
  },
  pop() { Audio_.tone({ f: 420, f2: 160, d: 0.08, v: 0.6 }); Audio_.noise({ d: 0.04, v: 0.4, f: 1200 }); },
  thud() { Audio_.tone({ f: 120, f2: 50, d: 0.12, v: 0.6 }); },
  blink() { Audio_.noise({ d: 0.1, v: 0.4, type: 'lowpass', f: 700 }); },
  step() { Audio_.noise({ d: 0.03, v: 0.12, type: 'lowpass', f: 500 }); },
  cheer() {
    if (!Audio_.ctx) return;
    const t = Audio_.ctx.currentTime;
    for (let i = 0; i < 6; i++) Audio_.noise({ t: t + i * 0.12, a: 0.2, d: 1.2, v: 0.12, f: 900 + Math.random() * 1400, q: 0.5 });
  },
};
