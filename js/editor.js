/* =========================================================
   편집 모드 — 게임 화면에서 바로 위치·글씨 크기·간격을 고친다.

   E          편집 모드 켜기/끄기 (켜면 게임이 멈춘다). 주소에 ?edit=1 을 붙여도 켜진다
   클릭        요소 선택 (Alt+클릭 또는 [ 키 = 바깥 요소 선택)
   드래그      위치 이동         방향키 1px / Shift+방향키 10px
   휠          글씨 크기 (글자가 없는 요소는 크기 배율)   Shift+휠 = 미세 조절
   Alt+휠      자간              Ctrl+휠 = 행간
   G          같은 종류 전부 / 이것만 바꾸기 전환
   Delete     선택한 요소의 수정 되돌리기
   Ctrl+Z     실행 취소
   S          저장: custom.js 내려받기 → js 폴더의 custom.js 에 덮어쓰기 (패널의 버튼도 같음)
   R          저장 안 한 수정 전부 버리기
   단축키는 한글 입력 상태(ㄷ·ㄴ·ㄱ·ㅎ·ㅋ)에서도 먹는다

   수정값은 브라우저에도 임시 저장되어 새로고침해도 남는다.
   게임에 영구 반영되는 건 js/custom.js 파일이다.
   ========================================================= */

const Editor = (() => {
  const DRAFT_KEY = 'after6-custom-draft';
  const SKIP = new Set(['scene', 'studio', 'in', 'sel', 'hot', 'go', 'out', 'done', 'approved', 'pop', 'urgent', 'hidden', 'bad', 'paused', 'editing']);
  const clone = (o) => JSON.parse(JSON.stringify(o || {}));
  const base = clone(typeof CUSTOM !== 'undefined' ? CUSTOM : {});

  let data = base;
  let dirty = false;
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (d && JSON.stringify(d) !== JSON.stringify(base)) { data = d; dirty = true; }
    else localStorage.removeItem(DRAFT_KEY);
  } catch (e) { /* 저장소를 못 쓰면 임시 저장 없이 동작 */ }

  /* ---------- 수정값을 CSS 로 적용 ---------- */
  const styleEl = document.createElement('style');
  styleEl.id = 'custom-style';
  document.head.appendChild(styleEl);
  function css() {
    return Object.entries(data).map(([sel, props]) =>
      `${sel} { ${Object.entries(props).map(([k, v]) => `${k}: ${v} !important;`).join(' ')} }`).join('\n');
  }
  function apply() { styleEl.textContent = css(); }
  apply();

  function saveDraft() {
    dirty = true;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch (e) { /* 무시 */ }
  }

  /* ---------- 선택자 만들기 ---------- */
  function part(node) {
    const cls = [...node.classList].find((c) => !SKIP.has(c));
    return cls ? `.${CSS.escape(cls)}` : node.tagName.toLowerCase();
  }
  function selectorFor(node, only) {
    const parts = [];
    for (let n = node; n && n !== $stage; n = n.parentElement) {
      let p = part(n);
      if (only && n.parentElement) {
        const sib = [...n.parentElement.children];
        if (sib.filter((x) => part(x) === p).length > 1) p += `:nth-child(${sib.indexOf(n) + 1})`;
      }
      parts.unshift(p);
    }
    return `#stage > ${parts.join(' > ')}`;
  }

  /* ---------- 상태 ---------- */
  const st = { on: false, sel: null, hover: null, only: false, drag: null, undo: [], lastWheel: 0, toast: '', toastT: 0 };

  function key() { return st.sel ? selectorFor(st.sel, st.only) : null; }
  function props(create) {
    const k = key();
    if (!k) return null;
    if (!data[k] && create) data[k] = {};
    return data[k] || {};
  }
  function remember() { st.undo.push(clone(data)); if (st.undo.length > 100) st.undo.shift(); }
  function setProp(name, value) {
    const p = props(true);
    if (value == null) delete p[name]; else p[name] = value;
    if (!Object.keys(p).length) delete data[key()];
    apply(); saveDraft();
  }
  const stageScale = () => $stage.getBoundingClientRect().width / W;
  const px = (v) => `${Math.round(v * 10) / 10}px`;
  function getTranslate() {
    const t = (props(false) || {}).translate;
    if (!t) return [0, 0];
    const [x, y] = t.split(' ').map(parseFloat);
    return [x || 0, y || 0];
  }
  function moveBy(dx, dy) {
    const [x, y] = getTranslate();
    const nx = Math.round(x + dx), ny = Math.round(y + dy);
    setProp('translate', !nx && !ny ? null : `${nx}px ${ny}px`);
  }
  const hasText = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());

  /* ---------- 화면 위에 그리는 표시 ---------- */
  const ui = document.createElement('div');
  ui.id = 'editor-ui';
  ui.innerHTML = `<div class="ed-box ed-hover"></div><div class="ed-box ed-sel"></div>
    <div class="ed-panel"><div class="ed-body"></div>
      <div class="ed-actions"><button type="button" class="ed-btn ed-save">custom.js 내려받기 (S)</button><button type="button" class="ed-btn ed-copy">내용 복사</button></div></div>
    <div class="ed-toast"></div>`;
  document.body.appendChild(ui);
  const [boxHover, boxSel, panel, toastEl] = ui.children;
  const panelBody = panel.querySelector('.ed-body');
  // 패널 내용은 매 프레임 다시 그리므로 버튼은 그 바깥(.ed-actions)에 고정해 둔다
  panel.querySelector('.ed-save').addEventListener('click', () => download());
  panel.querySelector('.ed-copy').addEventListener('click', () => copy());

  function place(box, node) {
    if (!node || !node.isConnected) { box.style.display = 'none'; return; }
    const r = node.getBoundingClientRect();
    Object.assign(box.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  }
  function toast(msg) { st.toast = msg; st.toastT = performance.now(); }

  function info() {
    if (!st.sel || !st.sel.isConnected) return '<p class="ed-dim">요소를 클릭해서 선택하세요.</p>';
    const cs = getComputedStyle(st.sel);
    const p = props(false) || {};
    const [x, y] = getTranslate();
    const row = (label, val, edited) => `<tr><th>${label}</th><td${edited ? ' class="ed-edited"' : ''}>${val}</td></tr>`;
    const ls = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    return `<div class="ed-sel-name">${key().replace('#stage > ', '')}</div>
      <table>
        ${row('글씨 크기', cs.fontSize, 'font-size' in p)}
        ${row('위치 이동', `x ${Math.round(x)} · y ${Math.round(y)}`, 'translate' in p)}
        ${row('크기 배율', p.scale || '1', 'scale' in p)}
        ${row('자간', ls, 'letter-spacing' in p)}
        ${row('행간', cs.lineHeight, 'line-height' in p)}
      </table>
      <div class="ed-mode">${st.only ? '● 이 요소만 바꾸는 중' : '● 같은 종류 전부 바꾸는 중'} <span>(G)</span></div>`;
  }
  function renderPanel() {
    const n = Object.keys(data).length;
    panelBody.innerHTML = `<div class="ed-title">편집 모드 <span>${dirty ? `저장 안 한 수정 ${n}곳` : `수정 ${n}곳 · 저장됨`}</span></div>
      ${info()}
      <div class="ed-help">
        <b>클릭</b> 선택 · <b>Alt+클릭</b> 바깥 요소 · <b>드래그/방향키</b> 이동<br>
        <b>휠</b> 글씨 크기 · <b>Alt+휠</b> 자간 · <b>Ctrl+휠</b> 행간 · <b>Shift</b> 미세<br>
        <b>Delete</b> 이 요소 원래대로 · <b>Ctrl+Z</b> 취소 · <b>R</b> 전부 버리기<br>
        <b>S</b> 저장(custom.js 내려받기) · <b>E</b> 편집 끝내고 게임 계속
      </div>`;
  }
  function frame() {
    if (st.on) {
      place(boxHover, st.hover !== st.sel ? st.hover : null);
      place(boxSel, st.sel);
      renderPanel();
      // 선택한 요소가 패널에 가리면 패널을 반대쪽으로 옮긴다
      if (st.sel && st.sel.isConnected) {
        const r = st.sel.getBoundingClientRect(), ph = panel.offsetHeight, pw = panel.offsetWidth;
        const hit = (l) => r.left < l + pw && r.right > l && r.bottom > innerHeight - 16 - ph && r.top < innerHeight - 16;
        panel.classList.toggle('right', hit(16) && !hit(innerWidth - 16 - pw));
      }
    }
    const age = performance.now() - st.toastT;
    toastEl.textContent = st.toast;
    toastEl.style.opacity = st.toast && age < 2600 ? 1 : 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- 요소 고르기 ---------- */
  function pick(cx, cy) {
    const full = W * H * 0.8;
    for (let n of document.elementsFromPoint(cx, cy)) {
      if (ui.contains(n) || n === $stage || n === document.body || n === document.documentElement) continue;
      if (!$stage.contains(n)) continue;
      while (n instanceof SVGElement && n.parentElement) n = n.parentElement;
      if (n instanceof SVGElement) continue;
      const r = n.getBoundingClientRect(), s = stageScale();
      if ((r.width / s) * (r.height / s) > full) continue; // 화면 전체를 덮는 배경 레이어는 건너뛴다
      return n;
    }
    return null;
  }

  /* ---------- 켜기 / 끄기 ---------- */
  function toggle() {
    st.on = !st.on;
    ui.classList.toggle('on', st.on);
    $stage.classList.toggle('editing', st.on);
    if (st.on) {
      Clock.pause();
      if (typeof Audio_ !== 'undefined' && Audio_.ctx) Audio_.ctx.suspend();
      toast('편집 모드: 게임이 멈췄어요');
    } else {
      st.sel = st.hover = null;
      place(boxSel, null); place(boxHover, null);
      Clock.resume();
      if (typeof Audio_ !== 'undefined' && Audio_.ctx) Audio_.ctx.resume();
    }
  }

  function fileText() {
    const body = Object.entries(data).map(([sel, p]) =>
      `  ${JSON.stringify(sel)}: {\n${Object.entries(p).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n  },`).join('\n');
    return `/* 편집 모드(E)에서 저장한 디자인 수정값.
   이 파일을 js/custom.js 에 덮어쓰면 게임에 반영된다. 직접 고쳐도 된다. */
const CUSTOM = {
${body}
};
`;
  }
  function download() {
    const text = fileText();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
    a.download = 'custom.js';
    document.body.appendChild(a); a.click(); a.remove();
    dirty = false;
    toast('custom.js 를 내려받았어요(다운로드 폴더). js 폴더의 custom.js 에 덮어쓰세요.');
  }
  // 내려받기가 막히는 브라우저용: 파일 내용을 복사해 GitHub 웹의 js/custom.js 에 붙여 넣는다
  async function copy() {
    const text = fileText();
    try { await navigator.clipboard.writeText(text); }
    catch (err) {
      const t = document.createElement('textarea');
      t.value = text; ui.appendChild(t); t.select();
      document.execCommand('copy'); t.remove();
    }
    dirty = false;
    toast('custom.js 내용을 복사했어요. js/custom.js 내용을 전부 지우고 붙여 넣으세요.');
  }

  /* ---------- 입력 ---------- */
  // 한글 입력 상태에서는 e.code 가 비거나 엉뚱할 수 있어서 글자(e.key)로도 키를 알아본다
  const HANGUL = { 'ㄷ': 'KeyE', 'ㄴ': 'KeyS', 'ㄱ': 'KeyR', 'ㅎ': 'KeyG', 'ㅋ': 'KeyZ' };
  const keyCode = (e) => HANGUL[e.key] || (/^[a-z]$/i.test(e.key) ? `Key${e.key.toUpperCase()}` : e.code);
  addEventListener('keydown', (e) => {
    const code = keyCode(e);
    if (code === 'KeyE' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); toggle(); return; }
    if (!st.on) return;
    e.preventDefault(); e.stopImmediatePropagation(); // 편집 중에는 게임에 키를 넘기지 않는다
    const step = e.shiftKey ? 10 : 1;
    if (e.code.startsWith('Arrow') && st.sel) {
      remember();
      moveBy(e.code === 'ArrowLeft' ? -step : e.code === 'ArrowRight' ? step : 0, e.code === 'ArrowUp' ? -step : e.code === 'ArrowDown' ? step : 0);
    } else if ((code === 'KeyZ') && (e.ctrlKey || e.metaKey)) {
      if (st.undo.length) { data = st.undo.pop(); apply(); saveDraft(); toast('실행 취소'); }
    } else if (code === 'KeyG') {
      st.only = !st.only; toast(st.only ? '이 요소만 바꿔요' : '같은 종류를 전부 바꿔요');
    } else if ((e.code === 'Delete' || e.code === 'Backspace') && st.sel) {
      remember(); delete data[key()]; apply(); saveDraft(); toast('이 요소를 원래대로 되돌렸어요');
    } else if (e.code === 'BracketLeft' && st.sel && st.sel.parentElement !== $stage) {
      st.sel = st.sel.parentElement;
    } else if (code === 'KeyS') {
      download();
    } else if (code === 'KeyR' && !e.ctrlKey && !e.metaKey) { // Ctrl/Cmd+R(새로고침)로 수정을 버리지 않게
      if (confirm('저장(내려받기) 안 한 수정을 전부 버리고 custom.js 상태로 돌아갈까요?')) {
        remember(); data = clone(base); apply();
        try { localStorage.removeItem(DRAFT_KEY); } catch (err) { /* 무시 */ }
        dirty = false; toast('수정을 버렸어요');
      }
    } else if (e.code === 'Escape') {
      st.sel = null;
    }
  }, true);

  addEventListener('pointerdown', (e) => {
    if (!st.on || ui.contains(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    let n = pick(e.clientX, e.clientY);
    if (e.altKey && n && n.parentElement && n.parentElement !== $stage) n = n.parentElement;
    if (st.sel && st.sel.isConnected && !e.altKey) {
      const r = st.sel.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) n = st.sel;
    }
    st.sel = n;
    if (n) { st.drag = { x: e.clientX, y: e.clientY, moved: false }; }
  }, true);
  addEventListener('pointermove', (e) => {
    if (!st.on) return;
    if (st.drag && st.sel) {
      const s = stageScale();
      const dx = (e.clientX - st.drag.x) / s, dy = (e.clientY - st.drag.y) / s;
      if (!st.drag.moved && Math.hypot(dx, dy) < 2) return;
      if (!st.drag.moved) { remember(); st.drag.moved = true; st.drag.start = getTranslate(); }
      const [sx, sy] = st.drag.start, nx = Math.round(sx + dx), ny = Math.round(sy + dy);
      setProp('translate', !nx && !ny ? null : `${nx}px ${ny}px`);
    } else {
      st.hover = pick(e.clientX, e.clientY);
    }
  }, true);
  addEventListener('pointerup', () => { st.drag = null; }, true);
  ['click', 'mousedown'].forEach((t) => addEventListener(t, (e) => { if (st.on && !ui.contains(e.target)) e.stopImmediatePropagation(); }, true));

  addEventListener('wheel', (e) => {
    if (!st.on || !st.sel) return;
    e.preventDefault();
    const now = performance.now();
    if (now - st.lastWheel > 500) remember(); // 휠을 연달아 굴린 건 한 번의 수정으로 취소된다
    st.lastWheel = now;
    const dir = e.deltaY < 0 ? 1 : -1;
    const fine = e.shiftKey;
    const cs = getComputedStyle(st.sel);
    const fs = parseFloat(cs.fontSize);
    if (e.altKey) {
      const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing);
      setProp('letter-spacing', px(ls + dir * (fine ? 0.2 : 1)));
    } else if (e.ctrlKey || e.metaKey) {
      const lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight);
      setProp('line-height', px(Math.max(1, lh + dir * (fine ? 0.5 : 2))));
    } else if (hasText(st.sel) || st.sel.querySelector('b, i, span') && !st.sel.querySelector('img, svg')) {
      setProp('font-size', px(Math.max(4, fs + dir * (fine ? 0.5 : 2))));
    } else {
      const sc = parseFloat((props(false) || {}).scale || 1);
      const ns = Math.max(0.05, Math.round((sc + dir * (fine ? 0.01 : 0.05)) * 100) / 100);
      setProp('scale', ns === 1 ? null : String(ns));
    }
  }, { passive: false, capture: true });

  // 주소에 ?edit=1 을 붙이면 장면이 나온 뒤 편집 모드가 자동으로 켜진다 (E 키가 안 먹을 때)
  if (new URLSearchParams(location.search).get('edit') === '1') {
    setTimeout(() => { if (!st.on) toggle(); }, Number(new URLSearchParams(location.search).get('editDelay')) || 4500);
  }

  return {
    get on() { return st.on; },
    css,
  };
})();
