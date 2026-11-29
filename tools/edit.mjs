// 편집 모드 테스트: node edit.mjs <url> <outdir> '<plan>'  plan: [ms, act, ...args]
// act: shot name | key code(KeyE 등) [mods] | click x y [mods] | drag x1 y1 x2 y2 | wheel x y dy [mods] | eval js
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [url, outdir, planJson] = process.argv.slice(2);
const plan = JSON.parse(planJson); mkdirSync(outdir, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'ed-'))}`, '--window-size=1920,1080', '--hide-scrollbars', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list; for (let i = 0; i < 50; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(list.find((p) => p.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') console.log('EXC', JSON.stringify(m.params.exceptionDetails).slice(0, 500)); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
const t0 = Date.now();
const mods = (m = '') => (m.includes('alt') ? 1 : 0) | (m.includes('ctrl') ? 2 : 0) | (m.includes('shift') ? 8 : 0);
const mouse = (type, x, y, m, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, modifiers: mods(m), button: 'left', clickCount: 1, ...extra });
for (const [ms, act, ...a] of plan) {
  const d = ms - (Date.now() - t0); if (d > 0) await sleep(d);
  if (act === 'shot') { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 75 }); writeFileSync(join(outdir, `${a[0]}.jpg`), Buffer.from(r.data, 'base64')); }
  else if (act === 'key') { const [code, m] = a; const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers: mods(m), windowsVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : ({ ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46, Space: 32 })[code] });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mods(m) }); }
  else if (act === 'click') { await mouse('mouseMoved', a[0], a[1], a[2], { button: 'none' }); await mouse('mousePressed', a[0], a[1], a[2]); await mouse('mouseReleased', a[0], a[1], a[2]); }
  else if (act === 'drag') { await mouse('mousePressed', a[0], a[1]); for (let k = 1; k <= 6; k++) await mouse('mouseMoved', a[0] + (a[2] - a[0]) * k / 6, a[1] + (a[3] - a[1]) * k / 6, '', { buttons: 1 }); await mouse('mouseReleased', a[2], a[3]); }
  else if (act === 'wheel') { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: a[0], y: a[1], deltaX: 0, deltaY: a[2], modifiers: mods(a[3]) }); }
  else if (act === 'eval') { const r = await send('Runtime.evaluate', { expression: a[0], returnByValue: true }); console.log('EVAL', JSON.stringify(r.result && r.result.value)); }
}
ws.close(); ch.kill(); process.exit(0);
