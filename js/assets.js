// ─────────────────────────────────────────────────────────────
//  에셋 로딩: Figma에서 받은 PNG를 불러와 투명 여백을 잘라내고
//  캐릭터별로 같은 키(idle 기준)로 맞춥니다.
// ─────────────────────────────────────────────────────────────

const POSES = ['idle', 'swing', 'miss', 'special', 'win', 'lose'];
const CHAR_HEIGHT = 470; // idle 포즈의 화면상 높이(논리 px)

const Assets = {
  chars: {},   // chars[id][pose] = { canvas, w, h }, chars[id].scale
  pitcher: null,
  scenes: {},  // 스토리보드 이미지 (Image)
};

const SCENE_IMAGES = ['keyvisual', 'desk', 'ball', 'papers', 'clockout', 'meeting', 'empty', 'elevator', 'grip', 'strike', 'clock', 'impact', 'swing', 'serious', 'diamond'];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지 로드 실패: ' + src));
    img.src = src;
  });
}

function toCanvas(img) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}

// 알파 기준으로 여백 제거
function trimCanvas(c, threshold = 24) {
  let data;
  try { data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }
  catch (e) { return { canvas: c, w: c.width, h: c.height }; } // file:// 등으로 막힌 경우
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > threshold) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { canvas: c, w: c.width, h: c.height };
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  out.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h);
  return { canvas: out, w, h };
}

// 흰 배경 제거 (가장자리에서 flood fill) — 투수 뒷모습 컷용
function keyOutWhite(c) {
  const g = c.getContext('2d');
  let img;
  try { img = g.getImageData(0, 0, c.width, c.height); } catch (e) { return c; }
  const d = img.data, w = c.width, h = c.height;
  const isBg = (i) => {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    // 바닥 그림자까지 배경으로 처리 (하단 8%는 더 관대하게)
    const y = Math.floor(i / 4 / w);
    const th = y > h * 0.92 ? 150 : 190;
    return r > th && gg > th && b > th && Math.max(r, gg, b) - Math.min(r, gg, b) < 40;
  };
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) { stack.push(x, 0, x, h - 1); }
  for (let y = 0; y < h; y++) { stack.push(0, y, w - 1, y); }
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const p = y * w + x;
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    if (!isBg(i)) continue;
    d[i + 3] = 0;
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  // 가장자리 부드럽게: 투명 픽셀과 맞닿은 밝은 픽셀은 반투명
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] === 0) continue;
    if (d[i - 1] === 0 || d[i + 7] === 0 || d[i - w * 4 + 3] === 0 || d[i + w * 4 + 3] === 0) {
      const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
      if (lum > 150) d[i + 3] = 90;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

async function loadAssets(onProgress) {
  const jobs = [];
  for (const ch of CHARACTERS) {
    Assets.chars[ch.id] = {};
    for (const pose of POSES) {
      jobs.push(loadImage(`assets/chars/${ch.id}/${pose}.png`).then((img) => {
        Assets.chars[ch.id][pose] = trimCanvas(toCanvas(img));
      }));
    }
  }
  jobs.push(loadImage('assets/pitcher/gyejang_back.png').then((img) => {
    Assets.pitcher = trimCanvas(keyOutWhite(toCanvas(img)), 40);
  }));
  for (const name of SCENE_IMAGES) {
    jobs.push(loadImage(`assets/scenes/${name}.jpg`).then((img) => { Assets.scenes[name] = img; }));
  }
  let done = 0;
  await Promise.all(jobs.map((p) => p.then(() => onProgress && onProgress(++done / jobs.length))));
  for (const ch of CHARACTERS) {
    const set = Assets.chars[ch.id];
    set.scale = CHAR_HEIGHT / set.idle.h;
  }
}

// 발끝(하단 중앙) 기준으로 포즈 그리기
function drawPose(g, charId, pose, x, feetY, opt = {}) {
  const set = Assets.chars[charId];
  if (!set || !set[pose]) return;
  const p = set[pose];
  const s = set.scale * (opt.scale || 1);
  const w = p.w * s, h = p.h * s;
  g.save();
  g.translate(x, feetY);
  if (opt.rot) g.rotate(opt.rot);
  if (opt.flip) g.scale(-1, 1);
  if (opt.squash) g.scale(1 + opt.squash, 1 - opt.squash);
  if (opt.alpha != null) g.globalAlpha *= opt.alpha;
  if (opt.shadow) {
    g.shadowColor = opt.shadow; g.shadowBlur = 0; g.shadowOffsetX = 10; g.shadowOffsetY = 0;
  }
  g.drawImage(p.canvas, -w / 2, -h, w, h);
  g.restore();
  return { w, h };
}

// 이미지를 영역에 꽉 차게 (cover) 그리기
function drawCover(g, img, x, y, w, h, zoom = 1, fx = 0.5, fy = 0.5) {
  if (!img) return;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih) * zoom;
  const sw = w / s, sh = h / s;
  const sx = (iw - sw) * fx, sy = (ih - sh) * fy;
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
