/* 미니게임 5개.
   각 게임은 build(ctx) → { scene, play() } 를 돌려준다.
   play() 는 { ok, line } 으로 끝난다. 실패해도 다음 업무로 넘어간다(발표용). */

function deadline(parent, dur) {
  const d = el('div', 'deadline', parent);
  el('span', '', d, UI.deadline);
  const bar = el('div', 'dl-bar', d);
  const f = el('div', '', bar);
  return (t) => { f.style.transform = `scaleX(${clamp(1 - t / dur, 0, 1)})`; d.classList.toggle('urgent', t / dur > 0.7); };
}
/* 초 단위 오차 표기: +0.04s / −0.12s */
const fmtSec = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}s`;
function bigTime(parent, txt) { el('div', 'bg-time', parent, txt); }
function hint(parent, txt) { return el('div', 'play-hint', parent, `<kbd>SPACE</kbd> ${txt}`); }

const GAMES = {

  /* ===== 09:00 출근 엘리베이터: 문 닫히기 전에 슬라이딩 ===== */
  elevator(ctx) {
    const T = TASKS[0];
    const s = scene('g-elevator');
    const bg = el('img', 'full', s); bg.src = photo('13');
    const OX1 = 595, OX2 = 1321, OY1 = 138, OY2 = 1022, HALF = (OX2 - OX1) / 2;
    const doorL = el('div', 'door l', s), doorR = el('div', 'door r', s);
    [doorL, doorR].forEach((d) => { d.style.top = `${OY1}px`; d.style.height = `${OY2 - OY1}px`; });
    const setDoors = (p) => {
      const w = HALF * p;
      doorL.style.left = `${OX1}px`; doorL.style.width = `${w}px`;
      doorR.style.left = `${OX2 - w}px`; doorR.style.width = `${w}px`;
    };
    setDoors(0);
    const ZX1 = 240, ZX2 = 640, SLIDE = 520;
    // 엘리베이터 안 도착 지점(SAFE)과 바닥의 슬라이드 존. 존 안에서 누르면 SAFE 에 미끄러져 들어간다
    const safe = el('div', 'safe', s, '<span>SAFE</span>');
    safe.style.left = `${760 + 30}px`; safe.style.width = `${400 - 60}px`;
    const zone = el('div', 'zone', s, `<div class="zone-now">${T.now}</div><div class="zone-label">${T.zone}<i>›››</i></div>`);
    zone.style.left = `${ZX1}px`; zone.style.width = `${ZX2 - ZX1}px`;
    const doll = new Doll(s, ctx.char, { h: 780, x: -260, y: 1062, z: 6 });
    hint(s, T.hint);
    const dl = deadline(s, 3.4);

    return {
      scene: s,
      async play() {
        let pressT = -1, slideFrom = 0, state = 'run', fate = null, closeAt = 3.4, doneAt = null, stepF = -1, enterT = null;
        const off = Input.on(() => {
          if (state !== 'run') return;
          state = 'slide'; pressT = -2; slideFrom = doll.x; zone.classList.remove('ready'); zone.classList.add('used');
          doll.pose('special'); Sfx.whoosh();
        });
        const p0 = 0.6;
        await run((t) => {
          dl(t);
          // 문
          let p = clamp((t - p0) / (closeAt - p0), 0, 1);
          setDoors(ease.inOut(p));
          if (state === 'run') {
            doll.x = -260 + 520 * Math.max(0, t - 0.2);
            hop(doll, t, 9, 18, 7);
            zone.classList.toggle('ready', doll.x >= ZX1 && doll.x <= ZX2);
            const f = Math.floor(t * 9); if (f !== stepF) { stepF = f; if (f % 2) Sfx.step(); }
            if (AUTO && doll.x >= 440) Input.press('auto');
            if (doll.x > 2100 || t > closeAt + 0.2) { state = 'end'; fate = 'none'; doneAt = t; }
          } else if (state === 'slide') {
            if (pressT === -2) pressT = t;
            const k = clamp((t - pressT) / 0.5, 0, 1);
            doll.x = slideFrom + SLIDE * ease.out(k);
            doll.rot = -16; doll.dy = 30 * Math.sin(k * Math.PI) * -1 + 26;
            if (k >= 1) {
              const end = doll.x;
              if (end >= 760 && end <= 1160 && t < closeAt - 0.15) {
                fate = 'safe'; enterT = t;
                // 엘리베이터 안으로 들어감: 발을 문 아래 끝보다 위로 올리고 그림자는 끈다
                doll.root.style.zIndex = 3; doll.sh.style.display = 'none';
                doll.y = OY2 - 12;
                closeAt = Math.min(closeAt, t + 0.45);
              } else fate = end < 760 ? 'short' : 'over';
              state = 'end'; doneAt = t;
              doll.pose(fate === 'safe' ? 'win' : 'lose'); doll.rot = 0; doll.dy = 0;
            }
          }
          doll.draw();
          if (state === 'end') {
            if (fate === 'safe' && p >= 1 && !this._ding) { this._ding = 1; Sfx.ding(); doll.root.style.display = 'none'; }
            return t > Math.max(closeAt, doneAt) + 0.45;
          }
          return false;
        });
        off();
        const ok = fate === 'safe';
        // 보고서용 플레이 기록: q = 얼마나 잘했나(0~1), note = 한 줄 요약
        const margin = ok ? 3.4 - enterT : 0;
        return {
          ok, line: ok ? T.win : T.lose[fate === 'none' ? 1 : 0],
          q: ok ? clamp(margin / 1.2, 0.15, 1) : 0,
          note: ok ? 'made the elevator' : fate === 'none' ? 'never slid in' : fate === 'short' ? 'slid short of the elevator' : 'slid past the elevator',
        };
      },
    };
  },

  /* ===== 10:30 기획안 검토: 날아오는 서류 3장을 쳐낸다 ===== */
  papers(ctx) {
    const T = TASKS[1];
    const s = scene('g-papers studio');
    bigTime(s, '10:30');
    el('div', 'lines', s);
    const doll = new Doll(s, ctx.char, { h: 780, x: 560, y: 1020 });
    const RX = 900, RY = 520;
    const ring = el('div', 'ring', s);
    ring.style.cssText = `left:${RX - 120}px;top:${RY - 120}px;width:240px;height:240px`;
    const ARR = [1.35, 2.35, 3.1], LEAD = [1.15, 1.0, 0.75];
    const D = T.doc;
    const papers = T.files.map((f, i) => {
      const p = el('div', `paper v${i}`, s, `<div class="pp-in">
          <div class="pp-top"><span class="pp-type">PPTX</span><span class="pp-name">${f.name}</span></div>
          <div class="pp-kicker">${D.kicker}</div>
          <div class="pp-title">${D.title}</div>
          <div class="pp-ver">${f.ver}</div>
          <div class="pp-chart"><b>${D.kpi}</b><i style="height:34%"></i><i style="height:52%"></i><i style="height:70%"></i><i class="hi" style="height:100%"></i></div>
          <div class="pp-foot"><span>${D.foot}</span><span>0${i + 1}</span></div>
        </div><div class="pp-ear"></div><div class="pp-stamp">${UI.approved[0]}</div>`);
      return { el: p, arr: ARR[i], lead: LEAD[i], y0: 220 + i * 140, state: 'wait', hitT: 0, vx: 0, vy: 0, x: 0, y: 0, r: 0 };
    });
    hint(s, T.hint);
    const dl = deadline(s, 4.0);
    return {
      scene: s,
      async play() {
        let hits = 0, swingT = -9, missT = -9;
        const t0 = Clock.now();
        const now = () => (Clock.now() - t0) / 1000;
        const off = Input.on(() => {
          const t = now();
          swingT = t; doll.pose('swing'); doll.draw();
          const cand = papers.filter((p) => p.state === 'fly').sort((a, b) => Math.abs(a.arr - t) - Math.abs(b.arr - t))[0];
          if (cand && Math.abs(cand.arr - t) <= TUNE.hitWindow) {
            cand.state = 'hit'; cand.hitT = t; cand.err = Math.abs(cand.arr - t); hits++;
            cand.vx = 900 + Math.random() * 500; cand.vy = -1500 - Math.random() * 300;
            cand.el.classList.add('approved');
            Sfx.crack(); shake(10, 160);
            ring.classList.add('pop'); setTimeout(() => ring.classList.remove('pop'), 180);
          } else Sfx.whoosh();
        });
        await run((t, dt) => {
          dl(t);
          if (t - swingT > 0.28 && t - missT > 0.45 && doll.p !== 'idle') { doll.pose('idle'); doll.draw(); }
          for (const p of papers) {
            if (p.state === 'wait' && t >= p.arr - p.lead) p.state = 'fly';
            if (p.state === 'fly') {
              const k = (t - (p.arr - p.lead)) / p.lead; // 0..1 at ring
              p.x = lerp(2120, RX, k); p.y = lerp(p.y0, RY, k) - Math.sin(k * Math.PI) * 90;
              p.r = lerp(-30, 8, k) + Math.sin(t * 14) * 6;
              if (AUTO && Math.abs(t - p.arr) < 0.02) Input.press('auto');
              if (t > p.arr + TUNE.hitWindow) { p.state = 'miss'; p.missT = t; missT = t; doll.pose('miss'); doll.draw(); Sfx.slap(); }
            } else if (p.state === 'miss') {
              const k = clamp((t - p.missT) / 0.9, 0, 1);
              p.x = lerp(RX, 520, Math.min(1, k * 3)); p.y = lerp(RY, 300, Math.min(1, k * 3)) + k * k * 900;
              p.r += dt * 260; p.el.style.opacity = 1 - k;
            } else if (p.state === 'hit') {
              p.vy += 2600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 900;
            }
            p.el.style.transform = `translate(${p.x - 105}px, ${p.y - 140}px) rotate(${p.r}deg)`;
            p.el.style.visibility = p.state === 'wait' ? 'hidden' : 'visible';
          }
          return t > 4.0;
        });
        off();
        const ok = hits >= 2;
        const line = hits === 3 ? T.win : hits === 0 ? T.lose : T.partial.replace('{n}', hits);
        return {
          ok, line, hits,
          shots: papers.map((p) => ({ ok: p.state === 'hit', q: p.state === 'hit' ? clamp(1 - p.err / TUNE.hitWindow, 0.15, 1) : 0 })),
          note: `hit ${hits}/3 proposals`,
        };
      },
    };
  },

  /* ===== 13:00 주간 회의: 눈싸움. 아무것도 누르면 안 된다 ===== */
  meeting(ctx) {
    const T = TASKS[2];
    const s = scene('g-meeting');
    const bg = el('img', 'full', s); bg.src = photo('14');
    el('div', 'vignette', s);
    const pill = el('div', 'dont', s, `<b>${T.cmd}</b><span>${T.hint}</span>`);
    const sub = el('div', 'subtitle', s);
    const lidT = el('div', 'lid top', s), lidB = el('div', 'lid bottom', s);
    const pings = T.pings.map((p, i) => {
      const n = el('div', 'ping', s, `<div class="ping-app">${p.app}<i>${UI.now}</i></div><div class="ping-text">${p.text}</div>`);
      n.style.top = `${190 + i * 150}px`;
      return n;
    });
    const dl = deadline(s, 4.5);
    return {
      scene: s,
      async play() {
        Audio_.bgm(false); Audio_.bgm(true, { mode: 'tension', bpm: 70 });
        let blinked = -1, talkI = -1;
        const off = Input.on(() => { if (blinked < 0) blinked = -2; });
        const TALK = [0.2, 1.5, 2.9];
        await run((t) => {
          dl(t);
          bg.style.transform = `scale(${1 + t * 0.035})`;
          const ti = TALK.filter((x) => t >= x).length - 1;
          if (ti !== talkI && ti >= 0) { talkI = ti; sub.textContent = T.talk[ti]; sub.classList.remove('in'); void sub.offsetWidth; sub.classList.add('in'); }
          T.pings.forEach((p, i) => {
            if (t >= p.t && !pings[i].classList.contains('in')) { pings[i].classList.add('in'); Sfx.ping(); }
          });
          if (blinked === -2) { blinked = t; Sfx.blink(); pill.remove(); }
          if (blinked >= 0) {
            const k = clamp((t - blinked) / 0.32, 0, 1), c = Math.sin(k * Math.PI);
            lidT.style.height = lidB.style.height = `${c * 545}px`;
            return t - blinked > 0.5;
          }
          return t > 4.5;
        });
        off();
        Audio_.bgm(false); Audio_.bgm(true, { mode: 'groove', bpm: 128 });
        if (blinked >= 0) return { ok: false, line: T.lose, q: 0, note: `blinked at ${blinked.toFixed(1)}s` };
        bg.src = photo('15');
        bg.style.transform = 'scale(1.04)';
        flash('#fff', 200);
        sub.textContent = T.after; pings.forEach((p) => p.classList.remove('in'));
        await wait(450);
        return { ok: true, line: T.win, q: 1, note: 'never blinked' };
      },
    };
  },

  /* ===== 15:00 급한 결재: 떨어지는 공 밑으로 가서 점프 캐치 ===== */
  catch(ctx) {
    const T = TASKS[3];
    const s = scene('g-catch studio');
    bigTime(s, '15:00');
    el('div', 'lines', s);
    const XL = Q.get('auto') ? 1180 : 760 + Math.random() * 620;
    const target = el('div', 'target', s);
    target.style.left = `${XL - 110}px`;
    const tag = el('div', 'drop-tag', s, T.tag);
    const ball = el('img', 'ball', s); ball.src = 'assets/props/ball.png';
    const doll = new Doll(s, ctx.char, { h: 640, x: 300, y: 1000 });
    hint(s, T.hint);
    const dl = deadline(s, 3.9);
    const GY = 990, BS = 96;
    return {
      scene: s,
      async play() {
        let dir = 1, jumpT = -1, state = 'run', fate = null, endT = 0, bx = XL, by = -200, vy = 0, stepF = -1, jumpDx = null;
        const t0 = Clock.now();
        const off = Input.on(() => {
          if (state !== 'run') return;
          state = 'jump'; jumpT = (Clock.now() - t0) / 1000;
          doll.pose('win'); Sfx.whoosh();
          jumpDx = Math.abs(doll.x - XL);
          if (jumpDx <= TUNE.catchRange) fate = 'catch';
        });
        const fallStart = 0.5, land = 3.8;
        await run((t, dt) => {
          dl(t);
          // 공
          if (fate !== 'catch' || t < jumpT + 0.12) {
            if (state !== 'floor') {
              const k = clamp((t - fallStart) / (land - fallStart), 0, 1);
              by = lerp(-200, GY - BS / 2, k * k);
              if (k >= 1 && state !== 'jump-caught') {
                state = 'floor'; vy = -520; fate = fate || 'drop'; endT = t;
                Sfx.thud();
                if (Math.abs(doll.x - XL) < 90) { doll.pose('lose'); }
              }
            } else { vy += 2400 * dt; by = Math.min(GY - BS / 2, by + vy * dt); if (by >= GY - BS / 2 && vy > 0) vy = -vy * 0.35; }
          } else {
            // 잡힘: 손으로 빨려 들어간다
            const hand = { x: doll.x - doll.img.offsetWidth * 0.26 * doll.flip, y: doll.y + doll.dy - doll.img.offsetHeight + 34 };
            bx = lerp(bx, hand.x, 0.45); by = lerp(by, hand.y, 0.45);
            if (!endT) { endT = t; Sfx.pop(); state = 'jump-caught'; }
          }
          const near = clamp((by + 200) / (GY + 200), 0, 1);
          target.style.opacity = 0.25 + near * 0.6;
          target.style.transform = `scale(${0.5 + near * 0.5})`;
          tag.style.transform = `translate(${bx + 54}px, ${by - 70}px)`;
          tag.style.opacity = state === 'run' || state === 'jump' ? 1 : 0;
          ball.style.transform = `translate(${bx - BS / 2}px, ${by - BS / 2}px) rotate(${t * 400}deg)`;
          ball.style.width = `${BS}px`;
          // 사람
          if (state === 'run') {
            doll.x += dir * 760 * dt;
            if (doll.x > 1660) { doll.x = 1660; dir = -1; }
            if (doll.x < 260) { doll.x = 260; dir = 1; }
            doll.flip = dir;
            hop(doll, t, 10, 14, 6);
            const f = Math.floor(t * 10); if (f !== stepF) { stepF = f; if (f % 2) Sfx.step(); }
            if (AUTO && Math.abs(doll.x - XL) < 30 && t > 1.2) Input.press('auto');
          } else if (jumpT >= 0) {
            const k = clamp((t - jumpT) / 0.6, 0, 1);
            doll.dy = -Math.sin(k * Math.PI) * 240; doll.rot = 0;
            if (k >= 1 && fate !== 'catch' && doll.p === 'win') { doll.pose('miss'); }
            if (k >= 1 && fate === 'catch') doll.dy = 0;
          }
          doll.draw();
          if (fate === 'catch' && endT && t > endT + 0.9) return true;
          if (fate === 'drop' && t > endT + 0.8) return true;
          return false;
        });
        off();
        const caught = fate === 'catch';
        return {
          ok: caught, line: caught ? T.win : T.lose,
          q: caught ? clamp(1 - jumpDx / TUNE.catchRange, 0.15, 1) : 0,
          note: caught ? 'caught the file' : jumpDx == null ? 'never jumped for the file' : 'dropped the file',
        };
      },
    };
  },

  /* ===== 17:59 정시 퇴근: 18:00:00 정각에 누른다 ===== */
  clock(ctx) {
    const T = TASKS[4];
    const s = scene('g-clock studio');
    el('div', 'clk-green a', s);
    el('div', 'clk-label', s, `<b>${UI.clockLabel[0]}</b><span>${UI.clockLabel[1]}</span>`);
    const CX = 960, CY = 540, R = 400;
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const a = i * 6 * Math.PI / 180, big = i % 5 === 0;
      const r1 = R - 34, r2 = R - (big ? 78 : 52);
      ticks += `<line x1="${Math.sin(a) * r1}" y1="${-Math.cos(a) * r1}" x2="${Math.sin(a) * r2}" y2="${-Math.cos(a) * r2}" stroke="${i === 30 ? '#FF915A' : '#0065F7'}" stroke-width="${big ? 11 : 6}" stroke-linecap="butt"/>`;
    }
    const svg = el('div', 'clock', s, `<svg viewBox="${-R - 20} ${-R - 20} ${R * 2 + 40} ${R * 2 + 40}" width="${R * 2 + 40}" height="${R * 2 + 40}">
      <defs><radialGradient id="cf" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#eef2f7"/></radialGradient></defs>
      <circle r="${R}" fill="url(#cf)" stroke="#4a5158" stroke-width="22"/>
      <circle r="${R - 11}" fill="none" stroke="#2c3338" stroke-width="3" opacity=".4"/>
      ${ticks}
      <g id="hh"><rect x="-9" y="-190" width="18" height="215" rx="6" fill="#1e2428"/></g>
      <g id="mh"><rect x="-7" y="-305" width="14" height="335" rx="5" fill="#1e2428"/></g>
      <g id="sh"><rect x="-3" y="-330" width="6" height="390" fill="#FF915A"/><circle r="16" fill="#FF915A"/></g>
      <circle r="7" fill="#1e2428"/>
    </svg>`);
    svg.style.left = `${CX - R - 20}px`; svg.style.top = `${CY - R - 20}px`;
    const digital = el('div', 'digital', s, '17:59:56.6');
    const cd = el('div', 'countdown', s);
    hint(s, T.hint);
    const hh = svg.querySelector('#hh'), mh = svg.querySelector('#mh'), sh = svg.querySelector('#sh');
    const START = 56.6, TARGET = 60 - START; // 3.4초 뒤가 18:00:00
    const setClock = (sec) => {
      const total = 17 * 3600 + 59 * 60 + sec;
      const h = (total / 3600) % 12, m = (total / 60) % 60, ss = total % 60;
      hh.setAttribute('transform', `rotate(${h * 30})`);
      mh.setAttribute('transform', `rotate(${m * 6})`);
      sh.setAttribute('transform', `rotate(${ss * 6})`);
      const T2 = Math.max(0, total);
      const hh2 = Math.floor(T2 / 3600), mm2 = Math.floor(T2 / 60) % 60, ss2 = T2 % 60;
      digital.textContent = `${hh2}:${String(mm2).padStart(2, '0')}:${ss2.toFixed(2).padStart(5, '0')}`;
    };
    setClock(START);
    const dl = deadline(s, TARGET + 0.4);
    return {
      scene: s,
      async play() {
        let pressT = -1, lastSec = Math.floor(START);
        const t0 = Clock.now();
        const off = Input.on(() => { if (pressT < 0) pressT = (Clock.now() - t0) / 1000; });
        await run((t) => {
          if (pressT >= 0) return true;
          dl(t);
          const sec = START + t;
          setClock(sec);
          const whole = Math.floor(sec);
          if (whole !== lastSec) {
            lastSec = whole; Sfx.tick();
            const left = 60 - whole;
            if (left <= 3 && left >= 1) { cd.textContent = left; cd.classList.remove('in'); void cd.offsetWidth; cd.classList.add('in'); Sfx.beep(false); }
          }
          if (AUTO && t >= TARGET) Input.press('auto');
          return t > TARGET + 0.6;
        });
        off();
        const err = pressT >= 0 ? pressT - TARGET : null;
        cd.classList.remove('in');
        if (err != null) setClock(START + pressT);
        if (err != null && Math.abs(err) <= TUNE.clockOk) {
          s.classList.add('done'); Sfx.beep(true); flash('rgba(92,255,104,.8)', 300);
          await wait(350);
          return { ok: true, err, line: T.win.replace('{err}', Math.abs(err).toFixed(2)), q: clamp(1 - Math.abs(err) / TUNE.clockOk, 0.15, 1), note: `clocked out ${fmtSec(err)}` };
        }
        Sfx.ng();
        await wait(250);
        return { ok: false, err, line: err != null && err < 0 ? T.early : T.late, q: 0, note: err != null && err < 0 ? 'left early' : 'stayed past 18:00' };
      },
    };
  },
};
