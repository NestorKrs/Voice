#!/usr/bin/env node
/*
 * editor-measure.cjs - browser proof for batch 20261220-1: lane header
 * alignment, ruler/waveform pointer origin, Mixer cut marks, studio
 * switching, the narrow clip list and the marker-load decode cost.
 *
 * Usage:
 *   node tools/editor-measure.cjs [--outDir /tmp/dist-check] [--port 4202]
 *     [--no-build] [--viewports "1920x1080,1600x900,1366x768,1280x720,1024x768"]
 *     [--repo <voice repo>]
 *
 * Builds only with --build (the task builds twice, outside this script).
 * Speech is mocked on the exact speechClient URL; no OpenRouter call.
 * Every viewport gets a fresh browser context; the preview server is fresh per run.
 */
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--outDir') out.outDir = argv[++i];
    else if (a === '--port') out.port = Number(argv[++i]);
    else if (a === '--no-build') out.noBuild = true;
    else if (a === '--build') out.build = true;
    else if (a === '--viewports') out.viewports = argv[++i];
    else if (a === '--repo') out.repo = argv[++i];
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error('unknown argument: ' + a);
  }
  return out;
}
const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('usage: node tools/editor-measure.cjs [--outDir /tmp/dist-check] [--port 4202] [--no-build] [--viewports "1920x1080,..."] [--repo <voice repo>]');
  process.exit(0);
}
const REPO = args.repo || (fs.existsSync('/workspace/voice/package.json') ? '/workspace/voice' : '/home/nestor/HERMES/Voice');
const OUT_DIR = args.outDir || '/tmp/dist-check';
const PORT = args.port || 4202;
const VIEWPORTS = (args.viewports || '1920x1080,1600x900,1366x768,1280x720,1024x768')
  .split(',').map((s) => { const [w, h] = s.trim().split('x').map(Number); if (!Number.isFinite(w) || !Number.isFinite(h)) throw new Error('bad viewport: ' + s); return { w, h, label: s.trim() }; });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const n = (v) => Math.round(v * 10) / 10;
const SPEECH = 'https://openrouter.ai/api/v1/audio/speech';

function loadPlaywright() {
  for (const c of [path.join(REPO, 'node_modules/playwright-core'), '/workspace/voice/node_modules/playwright-core', '/home/nestor/HERMES/Voice/node_modules/playwright-core']) {
    try { return require(c); } catch {}
  }
  throw new Error('playwright-core not found');
}
const { chromium } = loadPlaywright();

function wav() {
  const sr = 16000, dur = 6.0, len = Math.floor(sr * dur);
  const buf = Buffer.alloc(44 + len * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + len * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(len * 2, 40);
  let p = 44;
  for (let i = 0; i < len; i++) {
    const t = i / sr, phase = t % 0.9;
    const v = phase < 0.1 ? Math.sin(2 * Math.PI * 440 * t) * 0.3 : 0;
    buf.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767, p); p += 2;
  }
  return buf;
}

function build() {
  console.error('building ' + OUT_DIR + ' from ' + REPO);
  try {
    execFileSync('node', [path.join(REPO, 'node_modules/vite/bin/vite.js'), 'build', '--configLoader', 'native', '--outDir', OUT_DIR, '--emptyOutDir'], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    process.stderr.write(String(e.stderr || e.message) + '\n');
    process.exit(1);
  }
  console.error('build ok');
}

async function waitPort(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const res = await fetch('http://127.0.0.1:' + PORT + '/voice/app/'); if (res.ok) return; } catch {}
    await sleep(100);
  }
  throw new Error('preview did not start on port ' + PORT);
}

const INIT = () => {
  try { localStorage.setItem('voice.apiKey', 'measure-dummy-key'); } catch {}
  try { localStorage.setItem('voice.panelWidths', JSON.stringify({ left: 30, right: 70 })); } catch {}
  window.__decode = { calls: 0, ms: 0, stacks: [] };
  const wrap = (proto, method, label) => {
    if (!proto || !proto.prototype) return;
    const orig = proto.prototype[method];
    if (typeof orig !== 'function') return;
    proto.prototype[method] = function (...args) {
      const t0 = performance.now();
      window.__decode.calls += 1;
      const stack = (new Error().stack || '').split('\n').slice(1, 6).join(' | ');
      window.__decode.stacks.push({ label, stack, t: Math.round(performance.now()) });
      return orig.apply(this, args).then(
        (v) => { window.__decode.ms += performance.now() - t0; return v; },
        (e) => { window.__decode.ms += performance.now() - t0; throw e; }
      );
    };
  };
  if (window.AudioContext) wrap(window.AudioContext, 'decodeAudioData', 'AudioContext.decodeAudioData');
  if (window.OfflineAudioContext) wrap(window.OfflineAudioContext, 'startRendering', 'OfflineAudioContext.startRendering');
};

const BOX = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: n(r.top), left: n(r.left), width: n(r.width), height: n(r.height), right: n(r.right), bottom: n(r.bottom) };
};
const CS = (el, p) => (el ? getComputedStyle(el)[p] : null);
const NUM = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };

function pass(ok) { return ok ? 'PASS' : 'FAIL'; }

async function openAudio(page) {
  await page.waitForSelector('.text-panel textarea', { timeout: 10000 });
  const text = 'The quick brown fox jumps over the lazy dog. '.repeat(8) + 'Pack my box with five dozen liquor jugs. ';
  await page.fill('.text-panel textarea', text);
  await sleep(500);
  await page.locator('.start-btn').click();
  await page.waitForFunction(() => /Requests: [1-9]/.test(document.querySelector('.req-pill') ? document.querySelector('.req-pill').textContent : ''), null, { timeout: 20000 });
  await sleep(1500);
}

async function openClipEditor(page) {
  await page.getByRole('tab', { name: 'Clip editor' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.clip-row').length >= 1, null, { timeout: 20000 });
  await sleep(1200);
}

async function seedMarkers(page) {
  const info = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('voice-audio', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const keys = await new Promise((resolve, reject) => {
      const tx = db.transaction('chunks', 'readonly');
      const req = tx.objectStore('chunks').getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const fnv = (ks) => {
      const source = ks.join('|') + '-' + ks.length;
      let hash = 0x811c9dc5;
      for (let i = 0; i < source.length; i += 1) hash = Math.imul(hash ^ source.charCodeAt(i), 0x01000193);
      return 'a' + (hash >>> 0).toString(16).padStart(8, '0');
    };
    const sets = keys.map((k) => [k]);
    if (keys.length > 1) sets.push(keys);
    const probe = await (async () => {
      const db2 = await new Promise((res, rej) => { const r = indexedDB.open('voice-audio', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const bytes = await new Promise((res, rej) => { const tx = db2.transaction('chunks', 'readonly'); const r = tx.objectStore('chunks').get(keys[0]); r.onsuccess = () => { const v = r.result; res(v && v.bytes ? v.bytes : v); }; r.onerror = () => rej(r.error); });
      db2.close();
      const ctx = new AudioContext();
      const buf = await ctx.decodeAudioData(bytes.slice().buffer);
      const out = { rate: buf.sampleRate, total: buf.length };
      await ctx.close();
      return out;
    })();
    const markers = [1.5, 3, 4.5].map((s) => Math.round(s * probe.rate));
    const items = sets.map((ks) => ({
      k: fnv(ks),
      total: probe.total,
      rate: probe.rate,
      markers,
      names: ['M1', 'M2', 'M3', ''],
      fades: [{ inN: 0, outN: 0 }, { inN: 0, outN: 0 }, { inN: 0, outN: 0 }, { inN: 0, outN: 0 }],
    }));
    localStorage.setItem('voice.clipMarkers.v1', JSON.stringify({ v: 1, items }));
    return { keys, items };
  });
  return info;
}

async function noMarkerCount(page) {
  await page.getByRole('tab', { name: 'Mixer' }).click();
  await page.waitForSelector('.mixer-panel', { timeout: 10000 });
  await sleep(2500);
  return page.evaluate(() => document.querySelectorAll('.edit-cutmark').length);
}

async function a1Clip(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const n = (v) => Math.round(v * 10) / 10;
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: n(r.top), left: n(r.left), width: n(r.width), height: n(r.height), right: n(r.right), bottom: n(r.bottom) }; };
    const cs = (el, p) => (el ? getComputedStyle(el)[p] : null);
    const grid = q('.clip-timeline-grid');
    const left = q('.clip-lane-left');
    const right = q('.clip-lane-right');
    const spacer = q('.clip-ruler-spacer');
    const head = q('.clip-lane-left .edit-lane-head');
    const timeRow = q('.clip-time-row');
    const ruler = q('.edit-ruler');
    const clipRuler = q('.clip-ruler');
    const wave = q('.clip-wave');
    const timecode = q('.edit-timecode');
    const anc = (el) => { const out = []; let n = el; while (n && out.length < 8) { out.push((n.tagName || '?').toLowerCase() + (n.className && typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).join('.') : '')); n = n.parentElement; } return out; };
    const b = box;
    return {
      grid: b(grid), gridCols: grid ? cs(grid, 'gridTemplateColumns') : null,
      left: b(left), right: b(right), spacer: b(spacer), spacerHeight: spacer ? cs(spacer, 'height') : null,
      head: b(head), headText: head ? head.innerText : null,
      timeRow: b(timeRow), timeRowHeight: timeRow ? cs(timeRow, 'height') : null,
      ruler: b(ruler), clipRuler: b(clipRuler), wave: b(wave),
      timecode: timecode ? timecode.textContent : null,
      headWidth: head ? n(head.getBoundingClientRect().width) : null,
      leftWidth: left ? n(left.getBoundingClientRect().width) : null,
      rulerTopRelRight: ruler && right ? n(ruler.getBoundingClientRect().top - right.getBoundingClientRect().top) : null,
      waveTopRelRight: wave && right ? n(wave.getBoundingClientRect().top - right.getBoundingClientRect().top) : null,
      headTopRelWave: head && wave ? n(head.getBoundingClientRect().top - wave.getBoundingClientRect().top) : null,
      headTopRelRight: head && right ? n(head.getBoundingClientRect().top - right.getBoundingClientRect().top) : null,
      ancHead: anc(head), ancRuler: anc(ruler), ancWave: anc(wave), ancRight: anc(right), ancGrid: anc(grid), ancEditor: anc(q('.clip-editor')),
    };
  });
}

async function a2(page) {
  const ruler = await page.locator('.clip-ruler').boundingBox();
  const wave = await page.locator('.clip-wave').boundingBox();
  if (!ruler || !wave) return { skipped: 'missing ruler or waveform' };
  const readTime = () => page.evaluate(() => {
    const el = document.querySelector('.edit-timecode');
    return el ? el.textContent : null;
  });
  const parse = (text) => {
    if (!text) return null;
    const m = /^(\d+):(\d{2})\.(\d{3})/.exec(text.trim());
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) / 1000;
  };
  const points = [0.25, 0.5, 0.75];
  const out = [];
  for (const pct of points) {
    await page.mouse.click(ruler.x + ruler.width * pct, ruler.y + ruler.height / 2);
    await sleep(120);
    const rulerTime = parse(await readTime());
    await page.mouse.click(wave.x + wave.width * pct, wave.y + wave.height / 2);
    await sleep(120);
    const waveTime = parse(await readTime());
    out.push({ pct, rulerTime, waveTime });
  }
  return { ruler, wave, points: out, timecode: await readTime() };
}

async function a3(page, seeded) {
  await page.getByRole('tab', { name: 'Mixer' }).click();
  try {
    await page.waitForSelector('.edit-cutmark', { timeout: 15000 });
  } catch {}
  await sleep(900);
  const snap = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const qa = (s) => Array.from(document.querySelectorAll(s));
    const n = (v) => Math.round(v * 10) / 10;
    const lane = q('.mixer-lane');
    const lr = lane ? lane.getBoundingClientRect() : null;
    const marks = qa('.edit-cutmark').map((m) => {
      const r = m.getBoundingClientRect();
      const at = lr ? document.elementFromPoint(r.left + r.width / 2, lr.top + lr.height / 2) : null;
      return {
        left: n(r.left), width: n(r.width), relLeft: lr ? n(r.left - lr.left) : null, frac: lr ? n((r.left - lr.left) / lr.width) : null,
        pct: lr ? n(((r.left - lr.left) / lr.width) * 100) : null, flag: (m.textContent || '').trim(),
        at: at ? { tag: at.tagName, cls: typeof at.className === 'string' ? at.className : '' } : null,
        insideLane: Boolean(at && at.closest && at.closest('.mixer-lane')),
        overlay: Boolean(at && at.classList && at.classList.contains('edit-cutmarks')),
      };
    });
    return { count: marks.length, laneWidth: lr ? n(lr.width) : null, laneTop: lr ? n(lr.top) : null, marks, overlay: Boolean(q('.edit-cutmarks')) };
  });
  // zoom the Mixer view in once with a wheel over the voice lane
  const laneBox = await page.locator('.mixer-lane').first().boundingBox();
  if (laneBox) {
    await page.mouse.move(laneBox.x + laneBox.width / 2, laneBox.y + laneBox.height / 2);
    await page.mouse.wheel(0, -300);
    await sleep(900);
  }
  const afterZoom = await page.evaluate(() => {
    const n = (v) => Math.round(v * 10) / 10;
    return Array.from(document.querySelectorAll('.edit-cutmark')).map((m) => {
    const r = m.getBoundingClientRect();
    const lane = document.querySelector('.mixer-lane');
    const lr = lane ? lane.getBoundingClientRect() : null;
    return { left: n(r.left), relLeft: lr ? n(r.left - lr.left) : null, frac: lr ? n((r.left - lr.left) / lr.width) : null, pct: lr ? n(((r.left - lr.left) / lr.width) * 100) : null, flag: (m.textContent || '').trim() };
  });
  });
  const mixerGeom = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const n = (v) => Math.round(v * 10) / 10;
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: n(r.top), left: n(r.left), width: n(r.width), height: n(r.height), right: n(r.right), bottom: n(r.bottom) }; };
    const b = box;
    const row = q('.mixer-track-row');
    const head = q('.mixer-track-row .mixer-track-head');
    const lane = q('.mixer-lane');
    const rulerRow = q('.mixer-ruler-row');
    const ruler = q('.mixer-ruler');
    const timelineRows = q('.mixer-timeline-rows');
    return {
      head: b(head), lane: b(lane), rulerRow: b(rulerRow), ruler: b(ruler), row: b(row), timelineRows: b(timelineRows),
      headText: head ? head.innerText : null,
      headWidth: head ? n(head.getBoundingClientRect().width) : null,
      laneLeftRelRow: lane && row ? n(lane.getBoundingClientRect().left - row.getBoundingClientRect().left) : null,
      rulerTopRelTimeline: rulerRow && timelineRows ? n(rulerRow.getBoundingClientRect().top - timelineRows.getBoundingClientRect().top) : null,
      laneTopRelRow: lane && row ? n(lane.getBoundingClientRect().top - row.getBoundingClientRect().top) : null,
      headTopRelLane: head && lane ? n(head.getBoundingClientRect().top - lane.getBoundingClientRect().top) : null,
      rulerToLane: ruler && lane ? n(lane.getBoundingClientRect().top - ruler.getBoundingClientRect().top) : null,
    };
  });
  return { seeded, snap, afterZoom, mixerGeom };
}

async function a4(page) {
  const snap = () => page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const tabs = Array.from(document.querySelectorAll('.studio-tab')).map((b) => ({
      text: (b.textContent || '').trim(), selected: b.getAttribute('aria-selected'), disabled: b.disabled, title: b.getAttribute('title'),
    }));
    return {
      tabs,
      mixerRoot: Boolean(q('.mixer-panel')),
      editorRoot: Boolean(q('.clip-editor')),
      appClass: q('.app') ? q('.app').className : null,
      clipScope: (q('.studio-head-group select[aria-label="Audio to edit"]') || {}).value || null,
      mixerScope: (q('.editor-scope-select[aria-label="Voice source"]') || {}).value || null,
    };
  });
  const out = [];
  await page.getByRole('tab', { name: 'Script' }).click();
  await sleep(700);
  out.push({ step: 'start (Script)', ...(await snap()) });
  for (const name of ['Mixer', 'Clip editor', 'Mixer', 'Script']) {
    await page.getByRole('tab', { name }).click();
    await sleep(900);
    out.push({ step: 'click ' + name, ...(await snap()) });
  }
  return out;
}

async function noAudioTabs(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll('.studio-tab')).map((b) => ({
    text: (b.textContent || '').trim(), disabled: b.disabled, title: b.getAttribute('title'),
  })));
}

async function a5(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const qa = (s) => Array.from(document.querySelectorAll(s));
    const n = (v) => Math.round(v * 10) / 10;
    const num = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
    const cs = (el, p) => (el ? getComputedStyle(el)[p] : null);
    const anc = (el) => { const out = []; let n = el; while (n && out.length < 8) { out.push((n.tagName || '?').toLowerCase() + (n.className && typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).join('.') : '')); n = n.parentElement; } return out; };
    const rows = qa('.clip-row');
    const row = rows[0];
    const list = q('.clip-list');
    const lb = list ? list.getBoundingClientRect() : null;
    const lc = list ? getComputedStyle(list) : null;
    const contentRight = lb && lc ? n(lb.right - num(lc.paddingRight) - (lb.width - list.clientWidth)) : null;
    const contentWidth = lb && lc ? n(lb.width - num(lc.paddingLeft) - num(lc.paddingRight) - (lb.width - list.clientWidth)) : null;
    const rowBox = row ? row.getBoundingClientRect() : null;
    const del = row ? row.querySelector('.clip-delete') : null;
    const db = del ? del.getBoundingClientRect() : null;
    const all = q('.clip-select-all');
    const sw = all ? all.querySelector('.switch') : null;
    const sb = sw ? sw.getBoundingClientRect() : null;
    const name = row ? row.querySelector('.clip-name') : null;
    const dur = row ? row.querySelector('.clip-duration') : null;
    const tracks = row ? cs(row, 'gridTemplateColumns').split(' ').map((t) => (t === 'none' ? null : num(t))) : null;
    return {
      viewport: { innerW: window.innerWidth, innerH: window.innerHeight },
      list: lb ? { box: { left: n(lb.left), right: n(lb.right), width: n(lb.width), top: n(lb.top), height: n(lb.height) }, clientWidth: list.clientWidth, scrollWidth: list.scrollWidth, paddingRight: lc.paddingRight, scrollbar: n(lb.width - list.clientWidth) } : null,
      contentRight, contentWidth,
      row: rowBox ? { left: n(rowBox.left), right: n(rowBox.right), width: n(rowBox.width) } : null,
      rowRightDelta: rowBox && contentRight ? n(rowBox.right - contentRight) : null,
      rowWidthDelta: rowBox && contentWidth ? n(rowBox.width - contentWidth) : null,
      delete: db ? { right: n(db.right), width: n(db.width) } : null,
      deleteRightDelta: db && contentRight ? n(db.right - contentRight) : null,
      switch: sb ? { right: n(sb.right), width: n(sb.width) } : null,
      switchRightDelta: sb && db ? n(sb.right - db.right) : null,
      selectAll: all ? { paddingRight: cs(all, 'padding-right'), width: cs(all, 'width') } : null,
      name: name ? { width: n(name.getBoundingClientRect().width), display: cs(name, 'display') } : null,
      duration: dur ? { width: dur ? n(dur.getBoundingClientRect().width) : null, display: dur ? cs(dur, 'display') : null, visibility: dur ? cs(dur, 'visibility') : null } : null,
      tracks,
      nameTrack: tracks ? tracks[2] ?? null : null,
      durationTrack: tracks ? tracks[7] ?? null : null,
      textPanel: q('.text-panel') ? { width: n(q('.text-panel').getBoundingClientRect().width) } : null,
      columns: q('.columns') ? { template: cs(q('.columns'), 'gridTemplateColumns') } : null,
      ancRow: anc(row), ancList: anc(list), ancEditor: anc(q('.clip-editor')),
    };
  });
}

async function decodeSnap(page) {
  return page.evaluate(() => ({
    calls: window.__decode ? window.__decode.calls : null,
    ms: window.__decode ? Math.round(window.__decode.ms) : null,
    last: window.__decode && window.__decode.stacks.length ? window.__decode.stacks[window.__decode.stacks.length - 1] : null,
  }));
}

async function a6Flow(page) {
  const reset = () => page.evaluate(() => { window.__decode.calls = 0; window.__decode.ms = 0; window.__decode.stacks = []; });
  const snap = () => decodeSnap(page);
  const out = {};
  // action 1: open the Mixer once
  await reset();
  await page.evaluate(() => {
    window.__cutmark = { t0: null, t: null };
    const obs = new MutationObserver(() => {
      if (!window.__cutmark.t && document.querySelector('.edit-cutmark')) window.__cutmark.t = performance.now();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    window.__cutmark.t0 = performance.now();
    document.querySelectorAll('.studio-tab')[0].click();
  });
  let cutmarkMs = null;
  try {
    await page.waitForFunction(() => document.querySelector('.edit-cutmark'), null, { timeout: 15000 });
    cutmarkMs = await page.evaluate(() => (window.__cutmark.t && window.__cutmark.t0 ? Math.round(window.__cutmark.t - window.__cutmark.t0) : null));
  } catch {}
  await sleep(1200);
  out.open = { ...(await snap()), cutmarkMs };
  // action 2: change the Mixer scope once
  await reset();
  const scopeOptions = await page.evaluate(() => Array.from(document.querySelectorAll('.editor-scope-select[aria-label="Voice source"] option')).map((o) => o.value));
  if (scopeOptions.includes('chunk-0')) {
    await page.selectOption('.editor-scope-select[aria-label="Voice source"]', 'chunk-0');
    await sleep(2500);
  }
  out.scopeChange = { ...(await snap()), options: scopeOptions };
  // action 3: close and open again
  await reset();
  await page.getByRole('tab', { name: 'Script' }).click();
  await sleep(700);
  await page.getByRole('tab', { name: 'Mixer' }).click();
  try {
    await page.waitForFunction(() => document.querySelector('.edit-cutmark'), null, { timeout: 15000 });
  } catch {}
  await sleep(1200);
  out.closeOpen = { ...(await snap()) };
  return out;
}

(async () => {
  if (args.build) build();
  const preview = spawn('npx', ['vite', 'preview', '--configLoader', 'native', '--outDir', OUT_DIR, '--base', '/voice/app/', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: REPO, stdio: 'ignore' });
  const browser = await chromium.launch({ executablePath: '/opt/playwright/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
  const results = [];
  try {
    await waitPort();
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      await context.addInitScript(INIT);
      await page.route(SPEECH, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: wav() }));
      await page.goto('http://127.0.0.1:' + PORT + '/voice/app/', { waitUntil: 'networkidle' });
      await openAudio(page);
      await openClipEditor(page);

      const a5shot = await a5(page);
      const a1c = await a1Clip(page);
      const a2shot = await a2(page);
      // Close the clip editor before seeding: its close save must not wipe the seed.
      await page.getByRole('tab', { name: 'Script' }).click();
      await sleep(700);
      const seeded = await seedMarkers(page);
      const a3shot = await a3(page, seeded);
      const a4shot = await a4(page);
      let a6shot = null;
      if (vp.label === '1920x1080') {
        const ctx3 = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
        const p3 = await ctx3.newPage();
        const err3 = [];
        p3.on('pageerror', (e) => err3.push('pageerror: ' + e.message));
        await ctx3.addInitScript(INIT);
        await p3.route(SPEECH, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: wav() }));
        await p3.goto('http://127.0.0.1:' + PORT + '/voice/app/', { waitUntil: 'networkidle' });
        await openAudio(p3);
        await openClipEditor(p3);
        await p3.getByRole('tab', { name: 'Script' }).click();
        await sleep(700);
        await seedMarkers(p3);
        a6shot = await a6Flow(p3);
        a6shot.errors = err3;
        await ctx3.close();
      }
      const errorsFinal = errors.slice();

      // no-marker count, once, in a fresh context at 1920
      let noMarker = null;
      if (vp.label === '1920x1080') {
        const ctx2 = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
        const p2 = await ctx2.newPage();
        await ctx2.addInitScript(INIT);
        await p2.route(SPEECH, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: wav() }));
        await p2.goto('http://127.0.0.1:' + PORT + '/voice/app/', { waitUntil: 'networkidle' });
        await openAudio(p2);
        await openClipEditor(p2);
        noMarker = await noMarkerCount(p2);
        await ctx2.close();
      }

      results.push({ vp: vp.label, a5: a5shot, a1clip: a1c, a2: a2shot, seededKeys: seeded.keys.length, seededItems: seeded.items.length, a3: a3shot, a4: a4shot, a6: a6shot, noMarker, errors: errorsFinal });
      await context.close();
    }
  } finally {
    await browser.close().catch(() => {});
    preview.kill('SIGTERM');
  }

  const lines = [];
  const checks = [];
  const add = (name, ok, detail) => { lines.push(name + ': ' + (ok ? 'PASS' : 'FAIL') + ' | ' + detail); checks.push(ok); };
  for (const r of results) {
    lines.push('=== ' + r.vp + ' ===');
    // A1 clip editor
    const c = r.a1clip;
    const mg = r.a3 && r.a3.mixerGeom ? r.a3.mixerGeom : null;
    add('A1 headerWidth ' + r.vp, c.headWidth != null && c.leftWidth != null && Math.abs(c.headWidth - c.leftWidth) < 0.5, 'head=' + c.headWidth + ' column=' + c.leftWidth);
    add('A1 waveLeftRel ' + r.vp, c.wave && c.right ? Math.abs((c.wave.left - c.right.left)) <= 1 : false, 'waveLeft=' + (c.wave ? c.wave.left : null) + ' rightLeft=' + (c.right ? c.right.left : null) + ' delta=' + (c.wave && c.right ? n(c.wave.left - c.right.left) : null));
    add('A1 rulerTop ' + r.vp, c.rulerTopRelRight != null && mg ? Math.abs(c.rulerTopRelRight) <= 1 : false, 'clipRulerTopRelLane=' + c.rulerTopRelRight + ' (expect 0 at the top of the timeline column)');
    add('A1 frameTop ' + r.vp, mg && c.waveTopRelRight != null ? Math.abs(c.waveTopRelRight - mg.rulerToLane) <= 1 : false, 'clipWaveTopRelLane=' + c.waveTopRelRight + ' mixerRulerToLane=' + (mg && mg.rulerToLane));
    add('A1 headVsFrame ' + r.vp, mg && c.headTopRelWave != null ? Math.abs(mg.headTopRelLane - c.headTopRelWave) <= 1 : false, 'mixerHeadTopRelLane=' + (mg && mg.headTopRelLane) + ' clipHeadTopRelWave=' + c.headTopRelWave);
    add('A1 voiceHeader ' + r.vp, /VOICE/.test(c.headText || '') && /^\d+:\d{2}\.\d{3}$/.test((c.headText || '').split('\n').filter((s) => /^\d+:\d{2}\.\d{3}$/.test(s.trim()))[0] || ''), JSON.stringify(c.headText));
    add('A1 mixerHeaderWidth ' + r.vp, mg && c.headWidth != null && Math.abs(mg.headWidth - c.headWidth) <= 0.5, 'mixerHead=' + (mg && mg.headWidth) + ' clipHead=' + c.headWidth);
    add('A1 mixerWaveLeftRel ' + r.vp, mg && c.wave && c.right ? Math.abs(mg.laneLeftRelRow - mg.headWidth) <= 1 && Math.abs(c.wave.left - c.right.left) <= 1 : false, 'mixerLaneLeftRelRow=' + (mg && mg.laneLeftRelRow) + ' mixerHeadWidth=' + (mg && mg.headWidth) + ' clipWaveLeftRelRight=' + (c.wave && c.right ? n(c.wave.left - c.right.left) : null));
    // A2
    if (r.a2 && r.a2.points) {
      const total = 6.0;
      for (const p of r.a2.points) {
        const okR = p.rulerTime != null && Math.abs(p.rulerTime - p.pct * total) <= 0.01 * total;
        const okW = p.waveTime != null && Math.abs(p.waveTime - p.pct * total) <= 0.01 * total;
        add('A2 ruler ' + r.vp + ' ' + Math.round(p.pct * 100) + '%', okR, 'expected=' + (p.pct * total).toFixed(3) + 's actual=' + (p.rulerTime == null ? 'null' : p.rulerTime.toFixed(3)) + 's timecode=' + JSON.stringify(r.a2.timecode));
        add('A2 wave ' + r.vp + ' ' + Math.round(p.pct * 100) + '%', okW, 'expected=' + (p.pct * total).toFixed(3) + 's actual=' + (p.waveTime == null ? 'null' : p.waveTime.toFixed(3)) + 's');
      }
    } else add('A2 ' + r.vp, false, JSON.stringify(r.a2));
    // A3 marks
    const marks = r.a3 && r.a3.snap ? r.a3.snap.marks : [];
    const expected = [25, 50, 75];
    const okCount = marks.length === 3;
    add('A3 markCount ' + r.vp, okCount, 'count=' + marks.length + ' seededItems=' + r.seededItems);
    let maxDelta = 0;
    marks.forEach((mk, i) => { if (mk.pct != null) maxDelta = Math.max(maxDelta, Math.abs(mk.pct - expected[i])); });
    add('A3 markPct ' + r.vp, okCount && maxDelta <= 0.5, 'maxPctDelta=' + n(maxDelta) + ' marks=' + JSON.stringify(marks.map((x) => ({ pct: x.pct, flag: x.flag, at: x.at, insideLane: x.insideLane, overlay: x.overlay }))));
    add('A3 noIntercept ' + r.vp, marks.every((x) => x.insideLane && !x.overlay), 'marks=' + JSON.stringify(marks.map((x) => ({ at: x.at, insideLane: x.insideLane, overlay: x.overlay }))));
    add('A3 zoomMarks ' + r.vp, Array.isArray(r.a3.afterZoom) && r.a3.afterZoom.length === 3, 'afterZoom=' + JSON.stringify(r.a3.afterZoom));
    if (r.vp === '1920x1080') {
      add('A3 noMarkerCount', r.noMarker === 0, 'count=' + r.noMarker);
    } else {
      lines.push('A3 noMarkerCount ' + r.vp + ': not run (1920 only)');
    }
    // A4
    const steps = r.a4 || [];
    const byStep = {};
    for (const s of steps) byStep[s.step] = s;
    const checkStep = (label, mixer, editor, script) => {
      const s = byStep[label];
      if (!s) { add('A4 ' + label, false, 'missing step'); return; }
      const ok = s.mixerRoot === mixer && s.editorRoot === editor && (script ? !s.mixerRoot && !s.editorRoot : true);
      add('A4 ' + label, ok, 'mixerRoot=' + s.mixerRoot + ' editorRoot=' + s.editorRoot + ' tabs=' + JSON.stringify(s.tabs.map((t) => t.text + ':' + t.selected + (t.disabled ? '*' : ''))));
    };
    checkStep('click Mixer', true, false, false);
    checkStep('click Clip editor', false, true, false);
    checkStep('click Mixer', true, false, false);
    checkStep('click Script', false, false, true);
    add('A4 scopeKept', steps.length >= 5 && steps[1] && steps[1].mixerScope != null, 'clipScopeAfterSwitch=' + (steps[1] ? steps[1].clipScope : null) + ' mixerScopeAfterSwitch=' + (steps[1] ? steps[1].mixerScope : null));
    // A5
    const a5 = r.a5;
    add('A5 rowRight ' + r.vp, a5.rowRightDelta != null && a5.rowRightDelta <= 0, 'rowRightDelta=' + a5.rowRightDelta + ' contentRight=' + a5.contentRight);
    add('A5 deleteRight ' + r.vp, a5.deleteRightDelta != null && a5.deleteRightDelta <= 0, 'deleteRightDelta=' + a5.deleteRightDelta + ' deleteRight=' + (a5.delete ? a5.delete.right : null));
    add('A5 switchGap ' + r.vp, a5.switchRightDelta != null && Math.abs(a5.switchRightDelta) <= 1, 'switchRightDelta=' + a5.switchRightDelta);
    add('A5 timesHidden ' + r.vp, a5.duration ? ((a5.duration.display === 'none' || a5.duration.visibility === 'hidden') === (a5.list && a5.list.box.width < 700)) : false, 'listWidth=' + (a5.list ? a5.list.box.width : null) + ' expectHidden=' + (a5.list && a5.list.box.width < 700) + ' hidden=' + (a5.duration ? (a5.duration.display === 'none' || a5.duration.visibility === 'hidden') : null) + ' nameWidth=' + (a5.name ? a5.name.width : null) + ' tracks=' + JSON.stringify(a5.tracks));
    // A6 (measured once at 1920; the other viewports skip the decode counter)
    if (r.vp === '1920x1080') {
      const a6 = r.a6 || {};
      const d = (x) => (x && x.calls != null ? x.calls : null);
      add('A6 openDecodes ' + r.vp, d(a6.open) === 1, 'calls=' + d(a6.open) + ' ms=' + (a6.open && a6.open.ms) + ' cutmarkMs=' + (a6.open && a6.open.cutmarkMs));
      add('A6 scopeDecodes ' + r.vp, d(a6.scopeChange) === 1, 'calls=' + d(a6.scopeChange) + ' ms=' + (a6.scopeChange && a6.scopeChange.ms));
      add('A6 closeOpenDecodes ' + r.vp, d(a6.closeOpen) != null && d(a6.closeOpen) <= 1, 'calls=' + d(a6.closeOpen) + ' ms=' + (a6.closeOpen && a6.closeOpen.ms) + ' (0 = voice cached, not a re-decode)');
      add('A6 over300ms', !(a6.open && a6.open.ms > 300) && !(a6.scopeChange && a6.scopeChange.ms > 300) && !(a6.closeOpen && a6.closeOpen.ms > 300),
        'openMs=' + (a6.open && a6.open.ms) + ' scopeMs=' + (a6.scopeChange && a6.scopeChange.ms) + ' closeOpenMs=' + (a6.closeOpen && a6.closeOpen.ms));
    } else {
      lines.push('A6 open/scope/closeOpen ' + r.vp + ': not run (1920 only)');
    }
    lines.push('RAW ' + r.vp + ' ' + JSON.stringify({ a5: r.a5, a1clip: r.a1clip, a2: r.a2, seededItems: r.seededItems, a3: r.a3, a4: r.a4, a6: r.a6, noMarker: r.noMarker, errors: r.errors }));
  }
  lines.push('SUMMARY ' + checks.filter(Boolean).length + '/' + checks.length + ' PASS');
  console.log(lines.join('\n'));
  if (checks.some((x) => !x)) process.exitCode = 2;
})();