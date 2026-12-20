#!/usr/bin/env node
/*
 * clip-list-measure.cjs - browser proof for the clip list and the Script slide.
 *
 * Builds (optional) the Voice app into --outDir, serves it with vite preview on
 * --port, opens a fresh browser context per viewport, types fixed text, generates
 * one chunk through the mocked speech route, opens the Clip editor, cuts three
 * clips, waits for the panel transition to settle, and prints raw JSON per
 * viewport plus a SUMMARY with PASS/FAIL for the acceptance lines.
 *
 * All speech is mocked; nothing calls OpenRouter. No speech request is made
 * except the one mocked generation the flow needs to get audio into the cache.
 *
 * Usage:
 *   node tools/clip-list-measure.cjs [--outDir /tmp/dist-check] [--port 4173]
 *     [--no-build] [--viewports "1920x1080,..."]
 *
 * Requires playwright-core from the repo's node_modules and the Chromium at
 * /opt/playwright/chromium-1243/chrome-linux64/chrome.
 */
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--outDir') out.outDir = argv[++i];
    else if (a === '--port') out.port = Number(argv[++i]);
    else if (a === '--viewports') out.viewports = argv[++i];
    else if (a === '--no-build') out.noBuild = true;
    else if (a === '--samples') out.samples = true;
    else if (a === '--build') out.build = true;
    else if (a === '--repo') out.repo = argv[++i];
    
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error('unknown argument: ' + a);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('usage: node tools/clip-list-measure.cjs [--outDir /tmp/dist-check] [--port 4173] [--no-build] [--viewports "1920x1080,..."] [--repo <voice repo>]');
  process.exit(0);
}
const REPO = args.repo || (fs.existsSync('/workspace/voice/package.json') ? '/workspace/voice' : '/home/nestor/HERMES/Voice');
const OUT_DIR = args.outDir || '/tmp/dist-check';
const PORT = args.port || 4173;
const VIEWPORTS = (args.viewports || '1920x1080,1600x900,1366x768,1280x720,1024x768,390x844')
  .split(',')
  .map((s) => {
    const [w, h] = s.trim().split('x').map(Number);
    if (!Number.isFinite(w) || !Number.isFinite(h)) throw new Error('bad viewport: ' + s);
    return { w, h, label: s.trim() };
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadPlaywright() {
  const candidates = [
    path.join(REPO, 'node_modules/playwright-core'),
    '/workspace/voice/node_modules/playwright-core',
    '/home/nestor/HERMES/Voice/node_modules/playwright-core',
  ];
  for (const c of candidates) {
    try { return require(c); } catch {}
  }
  throw new Error('playwright-core not found; run from the Voice repo or pass --repo');
}
const { chromium } = loadPlaywright();

function wav() {
  const sr = 16000;
  const dur = 6.0;
  const n = Math.floor(sr * dur);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  let p = 44;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const phase = t % 0.9;
    const v = phase < 0.1 ? Math.sin(2 * Math.PI * 440 * t) * 0.3 : 0;
    buf.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767, p);
    p += 2;
  }
  return buf;
}

function build() {
  console.error('building ' + OUT_DIR + ' from ' + REPO);
  try {
    execFileSync('npx', ['vite', 'build', '--configLoader', 'native', '--outDir', OUT_DIR, '--emptyOutDir'], {
      cwd: REPO,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (e) {
    process.stderr.write(String(e.stderr || e.message) + '\n');
    process.exit(1);
  }
  console.error('build ok');
}

async function waitPort(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch('http://127.0.0.1:' + PORT + '/voice/app/');
      if (res.ok) return;
    } catch {}
    await sleep(100);
  }
  throw new Error('preview did not start on port ' + PORT);
}

const n = (v) => Math.round(v * 10) / 10;

const SNAPSHOT = () => {
  const q = (s) => document.querySelector(s);
  const qa = (s) => Array.from(document.querySelectorAll(s));
  const n = (v) => Math.round(v * 10) / 10;
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: n(r.top), left: n(r.left), width: n(r.width), height: n(r.height), bottom: n(r.bottom), right: n(r.right) };
  };
  const cs = (el, p) => (el ? getComputedStyle(el)[p] : null);
  const num = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
  const rows = qa('.clip-row');
  const rowBoxes = rows.slice(0, 4).map((row) => {
    const tracks = getComputedStyle(row).gridTemplateColumns.split(' ').map((t) => (t === 'none' ? null : parseFloat(t)));
    const kids = Array.from(row.children).map((c) => {
      const b = c.getBoundingClientRect();
      return { cls: c.className, x: n(b.x), y: n(b.y), width: n(b.width), height: n(b.height) };
    });
    const name = row.querySelector('.clip-name');
    const dur = row.querySelector('.clip-duration');
    return {
      index: row.dataset.clipRow,
      box: box(row),
      tracks,
      trackSum: n(tracks.reduce((a, b) => a + b, 0)),
      gaps: n(getComputedStyle(row).columnGap === 'normal' ? 0 : parseFloat(getComputedStyle(row).columnGap) * (tracks.length - 1)),
      nameTrack: tracks[2] ?? null,
      durationTrack: tracks[7] ?? null,
      nameBox: name ? box(name) : null,
      durationBox: dur ? box(dur) : null,
      durationCss: dur ? { whiteSpace: cs(dur, 'white-space'), minWidth: cs(dur, 'min-width'), textAlign: cs(dur, 'text-align') } : null,
      kids,
    };
  });
  const list = q('.clip-list');
  const listBox = list ? box(list) : null;
  const listCs = list ? {
    clientWidth: list.clientWidth,
    clientHeight: list.clientHeight,
    offsetWidth: list.offsetWidth,
    offsetHeight: list.offsetHeight,
    scrollWidth: list.scrollWidth,
    scrollHeight: list.scrollHeight,
    paddingLeft: cs(list, 'padding-left'),
    paddingRight: cs(list, 'padding-right'),
    paddingTop: cs(list, 'padding-top'),
    paddingBottom: cs(list, 'padding-bottom'),
    scrollbarWidth: list.offsetWidth - list.clientWidth,
    boxSizing: cs(list, 'box-sizing'),
    overflowY: cs(list, 'overflow-y'),
    width: cs(list, 'width'),
    marginRight: cs(list, 'margin-right'),
    flex: cs(list, 'flex'),
  } : null;
  const contentRight = listBox && listCs ? n(listBox.right - num(listCs.paddingRight) - listCs.scrollbarWidth) : null;
  const contentWidth = listBox && listCs ? n(listBox.width - num(listCs.paddingLeft) - num(listCs.paddingRight) - listCs.scrollbarWidth) : null;
  const firstRow = rows[0];
  const chain = [];
  let nodeEl = firstRow;
  while (nodeEl && nodeEl !== document.documentElement) {
    const b = nodeEl.getBoundingClientRect();
    const s = getComputedStyle(nodeEl);
    chain.push({
      tag: nodeEl.tagName,
      cls: typeof nodeEl.className === 'string' ? nodeEl.className : '',
      clientWidth: nodeEl.clientWidth,
      offsetWidth: nodeEl.offsetWidth,
      scrollWidth: nodeEl.scrollWidth,
      padding: s.padding,
      margin: s.margin,
      border: s.border,
      boxSizing: s.boxSizing,
      display: s.display,
      overflow: s.overflow,
      width: s.width,
      right: n(b.right),
    });
    nodeEl = nodeEl.parentElement;
  }
  const rowCss = firstRow ? {
    width: cs(firstRow, 'width'),
    marginRight: cs(firstRow, 'margin-right'),
    boxSizing: cs(firstRow, 'box-sizing'),
    padding: cs(firstRow, 'padding'),
    borderBottomWidth: cs(firstRow, 'border-bottom-width'),
    gridTemplateColumns: cs(firstRow, 'grid-template-columns'),
  } : null;
  const all = q('.clip-select-all');
  const allSwitch = all ? all.querySelector('.switch') : null;
  const deleteBtn = firstRow ? firstRow.querySelector('.clip-delete') : null;
  const ruler = q('.edit-ruler');
  const playLine = q('.clip-playhead-line');
  const playHandle = q('.clip-playhead-handle');
  const undoButtons = qa('button').filter((b) => /undo|redo|zoom out|zoom in/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '') + ' ' + (b.innerText || '')));
  const tag = q('.text-head-tags');
  const collapse = q('.text-panel-collapse');
  const handle = q('.col-handle');
  const doc = document.documentElement;
  const app = q('.app');
  const cols = q('.columns');
  const panel = q('.text-panel');
  const headSelect = q('.studio-head-group select[aria-label="Audio to edit"]');
  const downloadBtn = q('.studio-head-group .head-btn');
  const toolButtons = qa('.clip-editor .edit-tool');
  const squareButtons = qa('.studio-head button, .clip-editor .head-btn').filter((b) => {
    const r = b.getBoundingClientRect();
    const s = getComputedStyle(b);
    return s.borderRadius === '0px' && Math.abs(r.width - r.height) < 0.5;
  });
  const rulerLabels = qa('.edit-ruler .edit-tick').map((t) => (t.textContent || '').trim()).filter(Boolean);
  return {
    viewport: { innerW: window.innerWidth, innerH: window.innerHeight, dpr: window.devicePixelRatio, docScrollH: doc.scrollHeight, innerH: window.innerHeight, overflowX: doc.scrollWidth - window.innerWidth },
    appClass: app ? app.className : null,
    rows: rowBoxes,
    ancestorChain: chain,
    rowCount: rows.length,
    list: listBox && listCs ? { box: listBox, ...listCs, contentRight, contentWidth } : null,
    rowCss,
    rowRightDelta: firstRow && listBox ? n(firstRow.getBoundingClientRect().right - contentRight) : null,
    rowWidthDelta: firstRow && contentWidth ? n(firstRow.getBoundingClientRect().width - contentWidth) : null,
    allSwitchBox: allSwitch ? box(allSwitch) : null,
    deleteBox: deleteBtn ? box(deleteBtn) : null,
    allBox: all ? box(all) : null,
    selectAllCss: all ? { paddingRight: cs(all, 'padding-right'), width: cs(all, 'width'), boxSizing: cs(all, 'box-sizing') } : null,
    switchRightDelta: allSwitch && deleteBtn ? n(allSwitch.getBoundingClientRect().right - deleteBtn.getBoundingClientRect().right) : null,
    ruler: ruler ? { box: box(ruler), height: cs(ruler, 'height'), overflow: cs(ruler, 'overflow'), pointerEvents: cs(ruler, 'pointer-events'), labels: rulerLabels } : null,
    playhead: {
      line: playLine ? { box: box(playLine), background: cs(playLine, 'background-color'), width: cs(playLine, 'width') } : null,
      handle: playHandle ? { box: box(playHandle), borderTopColor: cs(playHandle, 'border-top-color'), borderTopWidth: cs(playHandle, 'border-top-width') } : null,
    },
    controls: {
      undoRedoZoomCount: undoButtons.length,
      undoRedoZoomLabels: undoButtons.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || b.innerText),
      tagLibraryPresent: Boolean(tag),
      collapsePresent: Boolean(collapse),
      collapseLabel: collapse ? (collapse.getAttribute('aria-label') || null) : null,
      colHandlePresent: Boolean(handle),
      toolButtons: toolButtons.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || b.innerText),
      toolButtonCount: toolButtons.length,
      squareHeadButtons: squareButtons.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || b.innerText),
    },
    columns: cols ? {
      style: cols.getAttribute('style'),
      transitionProperty: cs(cols, 'transition-property'),
      transitionDuration: cs(cols, 'transition-duration'),
      transitionTiming: cs(cols, 'transition-timing-function'),
      template: cs(cols, 'grid-template-columns'),
      resizingClass: cols.classList.contains('resizing'),
      resizingTransitionDuration: cs(cols, 'transition-duration'),
    } : null,
    textPanel: panel ? { box: box(panel), minWidth: cs(panel, 'min-width'), overflow: cs(panel, 'overflow') } : null,
    headFonts: {
      select: headSelect ? cs(headSelect, 'font-family') : null,
      download: downloadBtn ? cs(downloadBtn, 'font-family') : null,
    },
  };
};

async function attachCdp(page) {
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument', { depth: -1 });
  return { session, root };
}

async function matchedStyles(page, selector, props) {
  const handle = await page.evaluateHandle((sel) => document.querySelector(sel), selector);
  const { nodeId } = await page.context().newCDPSession ? { nodeId: null } : { nodeId: null };
  // Use the CSS domain through a session created per call; the object handle is
  // only used to get a node when the DOM domain is attached.
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const doc = await session.send('DOM.getDocument', { depth: -1 });
  const node = await session.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector });
  if (!node.nodeId) return { skipped: 'missing ' + selector };
  const styles = await session.send('CSS.getMatchedStylesForNode', { nodeId: node.nodeId });
  const rules = [];
  for (const batch of styles.matchedCSSRules || []) {
    const rule = batch.rule;
    const selectorText = (rule.selectorList && rule.selectorList.text) || rule.cssRule && rule.cssRule.selectorText || '';
    const decls = (rule.style && rule.style.cssProperties || []).map((p) => p.name + ': ' + p.value + (p.implicit ? ' (implicit)' : ''));
    rules.push({ selector: selectorText, declarations: decls, order: rules.length, origin: rule.origin, sheet: rule.styleSheetId });
  }
  return rules;
}

const waitRows = (page, min) => page.waitForFunction((min) => document.querySelectorAll('.clip-row').length >= min, min, { timeout: 30000 });

async function settle(page, ms = 800) {
  await sleep(ms);
}

(async () => {
  if (args.build) build();
  const preview = spawn(
    'npx',
    ['vite', 'preview', '--configLoader', 'native', '--outDir', OUT_DIR, '--base', '/voice/app/', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: REPO, stdio: 'ignore' }
  );
  const browser = await chromium.launch({
    executablePath: '/opt/playwright/chromium-1243/chrome-linux64/chrome',
    args: ['--no-sandbox'],
  });
  const results = [];
  const buildCss = {};
  try {
    for (const f of fs.readdirSync(path.join(OUT_DIR, 'assets'))) {
      if (!f.endsWith('.css')) continue;
      const buf = fs.readFileSync(path.join(OUT_DIR, 'assets', f));
      buildCss[f] = { sha256: crypto.createHash('sha256').update(buf).digest('hex'), length: buf.length };
    }
  } catch (e) { console.error('build css read failed: ' + e.message); }
  const repoDistCss = {};
  try {
    for (const f of fs.readdirSync('/workspace/voice/dist/assets')) {
      if (!f.endsWith('.css')) continue;
      const buf = fs.readFileSync('/workspace/voice/dist/assets/' + f);
      repoDistCss[f] = { sha256: crypto.createHash('sha256').update(buf).digest('hex'), length: buf.length };
    }
  } catch (e) { console.error('repo dist css read failed: ' + e.message); }
  try {
    await waitPort();
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      await context.addInitScript(() => { try { localStorage.setItem('voice.apiKey', 'measure-dummy-key'); } catch {} });
      await page.route('https://openrouter.ai/api/v1/audio/speech', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: wav() }));
      await page.goto('http://127.0.0.1:' + PORT + '/voice/app/', { waitUntil: 'networkidle' });
      await page.waitForSelector('.text-panel textarea', { timeout: 10000 });
      const text = 'The quick brown fox jumps over the lazy dog. '.repeat(8) + 'Pack my box with five dozen liquor jugs. ';
      await page.fill('.text-panel textarea', text);
      await sleep(600);
      const startDisabled = await page.locator('.start-btn').isDisabled().catch(() => true);
      if (startDisabled) throw new Error('Narrate is disabled before generation');
      await page.locator('.start-btn').click();
      await page.waitForFunction(() => /Requests: [1-9]/.test(document.querySelector('.req-pill') ? document.querySelector('.req-pill').textContent : ''), null, { timeout: 20000 }).catch(() => {});
      await page.getByRole('tab', { name: 'Clip editor' }).click();
      await waitRows(page, 1);
      const wave = page.locator('.clip-wave');
      const wb = await wave.boundingBox();
      await page.mouse.click(wb.x + wb.width * 0.5, wb.y + wb.height / 2);
      await page.keyboard.press('m');
      await sleep(300);
      await page.mouse.click(wb.x + wb.width * 0.9, wb.y + wb.height / 2);
      await page.keyboard.press('m');
      await sleep(600);
      await waitRows(page, 3).catch(() => {});
      // Let the clip-editor mode transition and any frame settle before measuring.
      await settle(page, 2500);

      const snap = await page.evaluate(SNAPSHOT);
      snap.vp = vp.label;
      snap.format = 'clip list + Script panel expanded';
      snap.errors = errors.slice();
      snap.harness = await page.evaluate(() => {
        const sheets = Array.from(document.styleSheets).map((s) => {
          let href = s.href || null;
          let len = null, md5 = null, head80 = null;
          if (href) {
            try {
              // fetch is not available in the old page context for data:/chrome:
              // use the XMLHttpRequest path for same-origin CSS only.
              const xhr = new XMLHttpRequest();
              xhr.open('GET', href, false);
              xhr.send();
              const text = xhr.responseText;
              len = text.length;
              head80 = text.slice(0, 80);
              // crypto.subtle requires a secure context; 127.0.0.1 counts.
              if (window.crypto && crypto.subtle) {
                crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then((buf) => {
                  // cannot return a promise from this sync function; store later
                });
              }
            } catch (e) { len = 'fetch-error: ' + e.message; }
          }
          return { href, len, head80, inlineStyles: document.querySelectorAll('style').length };
        });
        return { sheets, inlineStyleElements: document.querySelectorAll('style').length, serviceWorkers: 'see below', persistentContext: false };
      });
      // A2: fetch each href and compare with the build output, with real async md5.
      snap.cssFetch = await page.evaluate(async () => {
        const out = [];
        for (const sheet of Array.from(document.styleSheets)) {
          if (!sheet.href) { out.push({ href: null, inline: true, length: document.querySelectorAll('style').length }); continue; }
          try {
            const res = await fetch(sheet.href, { cache: 'no-store' });
            const text = await res.text();
            const buf = new TextEncoder().encode(text);
            const digest = await crypto.subtle.digest('SHA-256', buf);
            out.push({ href: sheet.href, length: text.length, sha256: Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join(''), head80: text.slice(0, 80), hasSelectAll66: text.includes('padding-right:66px'), rowWidth100: /width:100%/.test(text) });
          } catch (e) { out.push({ href: sheet.href, error: String(e) }); }
        }
        return out;
      });
      for (const entry of snap.cssFetch) {
        if (!entry.href) continue;
        const base = entry.href.split('/').pop();
        entry.buildMatch = buildCss[base] || null;
        entry.repoDistMatch = repoDistCss[base] || null;
        entry.matchesBuild = Boolean(entry.buildMatch && entry.sha256 === entry.buildMatch.sha256);
        entry.matchesRepoDist = Boolean(entry.repoDistMatch && entry.sha256 === entry.repoDistMatch.sha256);
      }
      // A3: the HTML the page loaded and the service worker registrations.
      snap.htmlHead = await page.evaluate(() => {
        const head = document.head || document.documentElement;
        const links = Array.from(head.querySelectorAll('link[rel="stylesheet"]')).map((l) => l.outerHTML);
        const scripts = Array.from(head.querySelectorAll('script[src]')).map((s) => s.outerHTML);
        return { linkStylesheets: links, scriptSrcs: scripts, documentOuterHead: document.documentElement.outerHTML.slice(0, 4000) };
      });
      snap.serviceWorkers = await page.evaluate(async () => {
        if (!navigator.serviceWorker) return { supported: false, registrations: [] };
        const regs = await navigator.serviceWorker.getRegistrations();
        return { supported: true, registrations: regs.map((r) => ({ scope: r.scope, active: r.active ? r.active.scriptURL : null })) };
      });

      // B1: matched rules for the row's width/margin/box-sizing/padding, via CDP.
      try {
        const { session } = await attachCdp(page);
        const rowSel = '.clip-row';
        const node = await session.send('DOM.querySelector', { nodeId: (await session.send('DOM.getDocument', { depth: -1 })).root.nodeId, selector: rowSel });
        if (node.nodeId) {
          const styles = await session.send('CSS.getMatchedStylesForNode', { nodeId: node.nodeId });
          const props = ['width', 'margin-right', 'box-sizing', 'padding'];
          const matched = [];
          for (const batch of styles.matchedCSSRules || []) {
            const rule = batch.rule;
            const selectorText = (rule.selectorList && rule.selectorList.text) || rule.cssRule && rule.cssRule.selectorText || '';
            const decls = (rule.style && rule.style.cssProperties || []).map((p) => p.name + ': ' + p.value + (p.implicit ? ' (implicit)' : ''));
            const hit = props.some((p) => decls.some((d) => d.startsWith(p + ':')));
            if (hit) matched.push({ selector: selectorText, declarations: decls, order: matched.length, origin: rule.origin, sheet: rule.styleSheetId });
          }
          snap.rowMatchedRules = matched;
        }
        const inline = await page.evaluate(() => document.querySelector('.clip-row') ? document.querySelector('.clip-row').getAttribute('style') : null);
        snap.rowInlineStyle = inline;
        await session.detach();
      } catch (e) {
        snap.rowMatchedRules = { error: String(e) };
      }

      // B2 is in the snapshot (switchRightDelta per viewport).

      // B3: a real mouse drag from the grip of row 1 to row 3, measured before the drop.
      const dragBox = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('.clip-row'));
        if (rows.length < 3) return { skipped: 'fewer than three rows' };
        const grip = rows[0].querySelector('.clip-grip');
        const gb = grip.getBoundingClientRect();
        const target = rows[2];
        const tb = target.getBoundingClientRect();
        return { grip: { x: gb.x, y: gb.y, width: gb.width, height: gb.height }, target: { x: tb.x, y: tb.y, width: tb.width, height: tb.height } };
      });
      if (dragBox.grip) {
        const gx = dragBox.grip.x + dragBox.grip.width / 2;
        const gy = dragBox.grip.y + dragBox.grip.height / 2;
        await page.mouse.move(gx, gy);
        await page.mouse.down();
        await page.mouse.move(gx + 12, gy, { steps: 2 });
        await sleep(200);
        snap.dragDragging = await page.evaluate(() => {
          const row = document.querySelector('.clip-row');
          const cs = getComputedStyle(row);
          return {
            className: row.className,
            backgroundColor: cs.backgroundColor,
            borderLeftWidth: cs.borderLeftWidth,
            boxShadow: cs.boxShadow,
            dropClass: document.querySelectorAll('.clip-row.drop-target')[0] ? document.querySelector('.clip-row.drop-target').className : null,
            dropBackground: document.querySelectorAll('.clip-row.drop-target')[0] ? getComputedStyle(document.querySelector('.clip-row.drop-target')).backgroundColor : null,
          };
        });
        const tx = dragBox.target.x + dragBox.target.width / 2;
        const ty = dragBox.target.y + dragBox.target.height / 2;
        await page.mouse.move(tx, ty, { steps: 3 });
        await sleep(200);
        snap.dragOver = await page.evaluate(() => {
          const rows = Array.from(document.querySelectorAll('.clip-row'));
          const over = rows.find((r) => r.classList.contains('drop-target'));
          const drag = rows.find((r) => r.classList.contains('reordering'));
          const cs = (el) => (el ? getComputedStyle(el) : null);
          return {
            dragClass: drag ? drag.className : null,
            dragBackground: cs(drag) ? cs(drag).backgroundColor : null,
            dragBorderLeftWidth: cs(drag) ? cs(drag).borderLeftWidth : null,
            dragBoxShadow: cs(drag) ? cs(drag).boxShadow : null,
            overClass: over ? over.className : null,
            overBackground: cs(over) ? cs(over).backgroundColor : null,
            overBorderLeftWidth: cs(over) ? cs(over).borderLeftWidth : null,
            overBoxShadow: cs(over) ? cs(over).boxShadow : null,
          };
        });
        // Winning rule for the dragged row's background-color via CDP.
        try {
          const { session } = await attachCdp(page);
          const node = await session.send('DOM.querySelector', { nodeId: (await session.send('DOM.getDocument', { depth: -1 })).root.nodeId, selector: '.clip-row.reordering' });
          if (node.nodeId) {
            const styles = await session.send('CSS.getMatchedStylesForNode', { nodeId: node.nodeId });
            const rules = [];
            for (const batch of styles.matchedCSSRules || []) {
              const rule = batch.rule;
              const selectorText = (rule.selectorList && rule.selectorList.text) || rule.cssRule && rule.cssRule.selectorText || '';
              const decls = (rule.style && rule.style.cssProperties || []).map((p) => p.name + ': ' + p.value + (p.implicit ? ' (implicit)' : ''));
              if (decls.some((d) => d.startsWith('background-color:') || d.startsWith('background:'))) rules.push({ selector: selectorText, declarations: decls, order: rules.length, origin: rule.origin, sheet: rule.styleSheetId });
            }
            snap.dragBackgroundRules = rules;
          }
          await session.detach();
        } catch (e) { snap.dragBackgroundRules = { error: String(e) }; }
        await page.mouse.up();
        await sleep(300);
      } else {
        snap.dragDragging = { skipped: 'missing grip or rows' };
      }

      // B4: sample the Script slide for 600ms each way with rAF + MutationObserver.
      snap.slide = await page.evaluate(async () => {
        const panel = document.querySelector('.text-panel');
        const cols = document.querySelector('.columns');
        const collapse = document.querySelector('.text-panel-collapse');
        const expand = collapse;
        if (!panel || !cols || !collapse) return { skipped: 'missing panel, columns or collapse' };
        const firstLineWidth = () => {
          const read = document.querySelector('.text-panel .text-read');
          if (!read) return null;
          const walker = document.createTreeWalker(read, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node && !node.nodeValue.trim()) node = walker.nextNode();
          if (!node) return null;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
          if (!rects.length) return null;
          const top = rects[0].top;
          const line = rects.filter((r) => Math.abs(r.top - top) < 1);
          const left = Math.min(...line.map((r) => r.left));
          const right = Math.max(...line.map((r) => r.right));
          return Math.round((right - left) * 10) / 10;
        };
        const minContent = () => {
          const clone = panel.cloneNode(true);
          clone.style.position = 'absolute';
          clone.style.left = '-10000px';
          clone.style.top = '0';
          clone.style.visibility = 'hidden';
          clone.style.width = 'min-content';
          clone.style.maxWidth = 'none';
          document.body.appendChild(clone);
          const w = clone.getBoundingClientRect().width;
          clone.remove();
          return Math.round(w * 10) / 10;
        };
        const animationsAt = () => {
          const out = [];
          for (const el of [panel, cols]) {
            for (const a of el.getAnimations()) out.push({ target: el === panel ? 'panel' : 'columns', name: a.animationName || null, transitionProperty: a.transitionProperty || null, transitionDuration: a.transitionDuration || null, computedTransitionDuration: getComputedStyle(el).transitionDuration, playState: a.playState, currentTime: a.currentTime, effect: a.effect && a.effect.target ? (a.effect.target.className || a.effect.target.tagName) : null });
          }
          return out;
        };
        const mutations = [];
        let obs = null;
        const startObserver = () => {
          obs = new MutationObserver((records) => {
            for (const rec of records) {
              mutations.push({ t: Math.round(performance.now()), target: rec.target === cols ? 'columns' : (rec.target === panel ? 'panel' : rec.target.className || rec.target.tagName), attr: rec.attributeName, oldValue: rec.oldValue, newValue: rec.target.getAttribute(rec.attributeName) });
            }
          });
          obs.observe(cols, { attributes: true, attributeOldValue: true, subtree: false });
          obs.observe(panel, { attributes: true, attributeOldValue: true, subtree: false });
        };
        const sample = async () => {
          const out = [];
          const t0 = performance.now();
          while (performance.now() - t0 < 600) {
            out.push({
              t: Math.round(performance.now() - t0),
              w: Math.round(panel.getBoundingClientRect().width * 10) / 10,
              template: getComputedStyle(cols).gridTemplateColumns,
              inline: cols.getAttribute('style'),
              appClass: document.querySelector('.app').className,
              firstLineWidth: firstLineWidth(),
              animations: animationsAt(),
            });
            await new Promise((r) => requestAnimationFrame(r));
          }
          return out;
        };
        startObserver();
        const minContentBefore = minContent();
        const beforeWidth = Math.round(panel.getBoundingClientRect().width * 10) / 10;
        const beforeTemplate = getComputedStyle(cols).gridTemplateColumns;
        const beforeClass = document.querySelector('.app').className;
        collapse.click();
        const collapseSamples = await sample();
        const collapsedWidth = Math.round(panel.getBoundingClientRect().width * 10) / 10;
        const collapsedTemplate = getComputedStyle(cols).gridTemplateColumns;
        const minContentCollapsed = minContent();
        const peakCollapse = collapseSamples.reduce((a, b) => (b.w > a.w ? b : a));
        const animationsPeak = peakCollapse.animations || [];
        const mutationsAtPeak = mutations.slice();
        expand.click();
        const expandSamples = await sample();
        const finalWidth = Math.round(panel.getBoundingClientRect().width * 10) / 10;
        const finalTemplate = getComputedStyle(cols).gridTemplateColumns;
        if (obs) obs.disconnect();
        const settleTime = (samples, end) => {
          for (let i = 0; i < samples.length; i++) {
            if (Math.abs(samples[i].w - end) <= 0.5 && samples.slice(i).every((s) => Math.abs(s.w - end) <= 0.5)) return samples[i].t;
          }
          return null;
        };
        const check = (samples, start, end, label) => {
          const widths = samples.map((s) => s.w);
          const maxW = Math.max(...widths);
          const minW = Math.min(...widths);
          const increasing = label === 'expand';
          const monotonic = widths.every((w, i) => i === 0 ? true : increasing ? w >= widths[i - 1] - 0.6 : w <= widths[i - 1] + 0.6);
          const overshootLow = increasing ? minW < start - 1 : minW < end - 1;
          const overshootHigh = maxW > Math.max(start, end) + 2;
          const lines = samples.map((s) => s.firstLineWidth).filter((v) => typeof v === 'number');
          const lineMin = lines.length ? Math.min(...lines) : null;
          const lineMax = lines.length ? Math.max(...lines) : null;
          return {
            label,
            start,
            end,
            maxW,
            minW,
            monotonic: monotonic ? 'yes' : 'no',
            overshootLow: overshootLow ? 'yes' : 'no',
            overshootHigh: overshootHigh ? 'yes' : 'no',
            duration: settleTime(samples, end),
            durationInRange: (() => { const d = settleTime(samples, end); return d !== null && d >= 180 && d <= 300; })(),
            firstLineStart: lines.length ? lines[0] : null,
            firstLineMin: lineMin,
            firstLineMax: lineMax,
            firstLineSpread: lines.length ? Math.round((lineMax - lineMin) * 10) / 10 : null,
            distinctTemplates: new Set(samples.map((s) => s.template)).size,
            firstOddTemplate: samples.find((s) => s.w < Math.min(start, end) - 1 || s.w > Math.max(start, end) + 1) || null,
            sampleCount: widths.length,
            maxSample: samples.find((s) => s.w === maxW) || null,
            animations: (samples.find((s) => s.w === maxW) || {}).animations || [],
          };
        };
        return {
          beforeWidth,
          beforeTemplate,
          beforeClass,
          minContentBefore,
          minContentCollapsed,
          collapseSamples,
          collapsedWidth,
          collapsedTemplate,
          expandSamples,
          finalWidth,
          finalTemplate,
          peakCollapse,
          animationsPeak,
          mutationsAtPeak: mutations.slice(0, 80),
          mutations,
          mutationCount: mutations.length,
          checks: {
            collapse: check(collapseSamples, beforeWidth, collapsedWidth, 'collapse'),
            expand: check(expandSamples, collapsedWidth, finalWidth, 'expand'),
          },
        };
      });

      if (args.samples && snap.slide && !snap.slide.skipped) {
        for (const dir of ['collapseSamples', 'expandSamples']) {
          for (const s of snap.slide[dir]) {
            console.log('SLIDE ' + vp.label + ' ' + (dir === 'collapseSamples' ? 'collapse' : 'expand') + ' t=' + s.t + ' w=' + s.w + ' template=' + s.template + ' inline=' + s.inline + ' firstLine=' + s.firstLineWidth + ' anim=' + ((s.animations || []).length));
          }
        }
        console.log('SLIDE-MUTATIONS ' + vp.label + ' ' + JSON.stringify((snap.slide.mutations || []).slice(0, 200)));
      }

      // A2 handle drag: element identity, a 6-step +11px mouse drag with per-step
      // widths and saved widths, then a dispatched-pointer-event variant.
      const handleInfo = await page.evaluate(() => {
        const n = (v) => Math.round(v * 10) / 10;
        const h = document.querySelector('.col-handle');
        if (!h) return { missing: true };
        const b = h.getBoundingClientRect();
        const cs = getComputedStyle(h);
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const top = document.elementFromPoint(cx, cy);
        const cols = document.querySelector('.columns');
        return {
          outerHTML: h.outerHTML,
          box: { x: n(b.x), y: n(b.y), width: n(b.width), height: n(b.height) },
          cursor: cs.cursor,
          pointerEvents: cs.pointerEvents,
          zIndex: cs.zIndex,
          position: cs.position,
          display: cs.display,
          touchAction: cs.touchAction,
          center: { x: n(cx), y: n(cy) },
          elementAtCenter: top ? { tag: top.tagName, cls: typeof top.className === 'string' ? top.className : '', isHandle: top === h } : null,
          resizing: cols ? cols.classList.contains('resizing') : null,
        };
      });
      snap.handleInfo = handleInfo;
      const savedState = () => page.evaluate(() => {
        const n = (v) => Math.round(v * 10) / 10;
        const panel = document.querySelector('.text-panel');
        const cols = document.querySelector('.columns');
        const h = document.querySelector('.col-handle');
        return {
          saved: localStorage.getItem('voice.panelWidths'),
          panelWidth: panel ? n(panel.getBoundingClientRect().width) : null,
          handleLeft: h ? n(h.getBoundingClientRect().left) : null,
          template: cols ? getComputedStyle(cols).gridTemplateColumns : null,
          resizing: cols ? cols.classList.contains('resizing') : null,
          animations: cols ? cols.getAnimations().length : null,
        };
      });
      const before = await savedState();
      snap.handleBefore = before;
      if (handleInfo && !handleInfo.missing && handleInfo.box && handleInfo.box.width > 0) {
        const hx = handleInfo.box.x + handleInfo.box.width / 2;
        const hy = handleInfo.box.y + handleInfo.box.height / 2;
        const steps = [];
        await page.mouse.move(hx, hy);
        await page.mouse.down();
        for (let i = 1; i <= 6; i++) {
          const px = hx + i * 11;
          await page.mouse.move(px, hy, { steps: 1 });
          await sleep(16);
          steps.push(await page.evaluate((pointerX) => {
            const n = (v) => Math.round(v * 10) / 10;
            const panel = document.querySelector('.text-panel');
            const cols = document.querySelector('.columns');
            const h = document.querySelector('.col-handle');
            const cs = getComputedStyle(cols);
            return {
              pointerX,
              panelWidth: panel ? n(panel.getBoundingClientRect().width) : null,
              handleLeft: h ? n(h.getBoundingClientRect().left) : null,
              resizing: cols.classList.contains('resizing'),
              transitionDuration: cs.transitionDuration,
              animations: cols.getAnimations().length,
              template: cs.gridTemplateColumns,
              saved: localStorage.getItem('voice.panelWidths'),
            };
          }, px));
        }
        await page.mouse.up();
        await sleep(300);
        const after = await savedState();
        snap.handleSteps = steps;
        snap.handleAfter = after;
        const panelDelta = after.panelWidth != null && before.panelWidth != null ? n(after.panelWidth - before.panelWidth) : null;
        snap.handleProbe = {
          startPointerX: hx,
          endPointerX: hx + 66,
          pointerDelta: 66,
          panelDelta,
          delta: panelDelta != null ? n(panelDelta - 66) : null,
          before,
          steps,
          after,
        };
        snap.handleDrag = steps[0] || null;
        snap.handleDrag2 = steps[steps.length - 1] || null;
      } else {
        snap.handleSteps = [];
        snap.handleAfter = { skipped: 'missing handle' };
        snap.handleProbe = { skipped: 'missing handle' };
        snap.handleDrag = { skipped: 'missing handle' };
        snap.handleDrag2 = { skipped: 'missing handle' };
      }
      // Dispatched pointer events (synthetic). The app calls setPointerCapture,
      // so a synthetic pointerId can be rejected; record the outcome either way.
      if (handleInfo && !handleInfo.missing && handleInfo.box && handleInfo.box.width > 0) {
        snap.handleDispatched = await page.evaluate(() => {
          const n = (v) => Math.round(v * 10) / 10;
          const h = document.querySelector('.col-handle');
          if (!h) return { skipped: 'missing handle' };
          const out = { events: [] };
          const fire = (type, px) => {
            const ev = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: px, clientY: 0 });
            let err = null;
            try { h.dispatchEvent(ev); } catch (e) { err = String((e && e.message) || e); }
            out.events.push({ type, px, err });
          };
          const rect = h.getBoundingClientRect();
          const startX = rect.x + rect.width / 2;
          fire('pointerdown', startX);
          for (let i = 1; i <= 6; i++) fire('pointermove', startX + i * 11);
          fire('pointerup', startX + 66);
          const panel = document.querySelector('.text-panel');
          const cols = document.querySelector('.columns');
          return {
            ...out,
            panelWidth: panel ? n(panel.getBoundingClientRect().width) : null,
            handleLeft: n(h.getBoundingClientRect().left),
            resizing: cols.classList.contains('resizing'),
            saved: localStorage.getItem('voice.panelWidths'),
            template: getComputedStyle(cols).gridTemplateColumns,
          };
        });
        await sleep(300);
      } else {
        snap.handleDispatched = { skipped: 'missing handle' };
      }

      console.log('MEASURE ' + JSON.stringify(snap));
      results.push(snap);
      await context.close();
    }
  } finally {
    await browser.close().catch(() => {});
    preview.kill('SIGTERM');
  }
  const failures = [];
  const slideFindings = [];
  const runtimeFindings = [];
  const alphaOf = (bg) => {
    const m = /rgba?\([^)]*,\s*([\d.]+)\s*\)/.exec(bg || '');
    return m ? Number(m[1]) : (bg && bg.startsWith('color(srgb') ? 0.3 : 0);
  };
  for (const r of results) {
    const sc = r.slide && r.slide.checks;
    const line1 = r.switchRightDelta !== null && Math.abs(r.switchRightDelta) <= 1;
    const hp = r.handleProbe;
    const line2 = !!(hp && hp.delta !== null && Math.abs(hp.delta) <= 2 && hp.steps && hp.steps.length === 6
      && hp.steps.every((s) => s.resizing === true && (s.transitionDuration === '0s' || s.transitionDuration === '0.000s') && s.animations === 0));
    const line3 = !!(sc && sc.collapse && sc.expand
      && sc.collapse.durationInRange && sc.expand.durationInRange
      && sc.collapse.firstLineSpread !== null && sc.collapse.firstLineSpread <= 1
      && sc.expand.firstLineSpread !== null && sc.expand.firstLineSpread <= 1
      && sc.collapse.monotonic === 'yes' && sc.expand.monotonic === 'yes'
      && sc.collapse.overshootHigh === 'no' && sc.expand.overshootHigh === 'no'
      && sc.collapse.overshootLow === 'no' && sc.expand.overshootLow === 'no');
    const line4 = r.rowRightDelta !== null && Math.abs(r.rowRightDelta) <= 1
      && r.rowWidthDelta !== null && Math.abs(r.rowWidthDelta) <= 1
      && !(r.dragDragging && r.dragDragging.className && r.dragDragging.className.includes('reordering') && alphaOf(r.dragDragging.backgroundColor) < 0.25)
      && !(r.dragOver && r.dragOver.overClass && r.dragOver.overClass.includes('drop-target') && alphaOf(r.dragOver.overBackground) < 0.15);
    console.log('ACCEPT ' + r.vp + ' | 1=' + (line1 ? 'PASS' : 'FAIL') + ' 2=' + (line2 ? 'PASS' : 'FAIL') + ' 3=' + (line3 ? 'PASS' : 'FAIL') + ' 4=' + (line4 ? 'PASS' : 'FAIL') + ' 5=npm test');
  }
  for (const r of results) {
    const staticFailures = [];
    if (r.rowCount < 3) staticFailures.push('rows=' + r.rowCount);
    if (!r.ruler || r.ruler.height !== '20px' || r.ruler.overflow !== 'hidden' || r.ruler.pointerEvents !== 'none') staticFailures.push('ruler');
    if (!r.playhead.line || r.playhead.line.background !== 'rgb(255, 111, 111)') staticFailures.push('playhead-line');
    if (!r.playhead.handle || r.playhead.handle.borderTopColor !== 'rgb(255, 111, 111)') staticFailures.push('playhead-handle');
    if (r.controls.undoRedoZoomCount !== 0) staticFailures.push('undo-redo-zoom-buttons=' + r.controls.undoRedoZoomCount);
    if (r.controls.tagLibraryPresent !== false) staticFailures.push('tag-library-present');
    if (r.controls.toolButtonCount !== 4) staticFailures.push('tool-buttons=' + r.controls.toolButtonCount);
    if (r.controls.squareHeadButtons.length !== 0) staticFailures.push('square-head-buttons=' + r.controls.squareHeadButtons.join(','));
    if (r.list && r.rowCss) {
      const okRight = r.rowRightDelta !== null && Math.abs(r.rowRightDelta) <= 1;
      const okWidth = r.rowWidthDelta !== null && Math.abs(r.rowWidthDelta) <= 1;
      if (!okRight) staticFailures.push('row-right-delta=' + r.rowRightDelta);
      if (!okWidth) staticFailures.push('row-width-delta=' + r.rowWidthDelta);
    }
    if (r.allSwitchBox && r.deleteBox) {
      const delta = Math.round(r.allSwitchBox.right - r.deleteBox.right);
      r.switchRightDelta = delta;
      if (Math.abs(delta) > 1) staticFailures.push('switch-right-delta=' + delta);
    }
    if (r.dragDragging && r.dragDragging.className && r.dragDragging.className.includes('reordering')) {
      const alpha = (bg) => {
        const m = /rgba?\([^)]*,\s*([\d.]+)\s*\)/.exec(bg || '');
        return m ? Number(m[1]) : (bg && bg.startsWith('color(srgb') ? 0.3 : 0);
      };
      if (alpha(r.dragDragging.backgroundColor) < 0.25) staticFailures.push('drag-alpha=' + r.dragDragging.backgroundColor);
      if (!/(^|\s)2\.8[0-9]*px 0px 0px 0px inset|(^|\s)3px 0px 0px 0px inset/.test(r.dragDragging.boxShadow || '')) staticFailures.push('drag-bar=' + r.dragDragging.boxShadow);
      if (r.dragOver && r.dragOver.overClass && r.dragOver.overClass.includes('drop-target')) {
        if (alpha(r.dragOver.overBackground) < 0.15) staticFailures.push('drop-alpha=' + r.dragOver.overBackground);
      } else staticFailures.push('drop-target-missing');
    } else staticFailures.push('drag-reordering-missing');
    if (!r.columns || (r.columns.transitionDuration !== '0s' && r.columns.transitionDuration !== '0.000s')) staticFailures.push('columns-transition-at-rest=' + r.columns.transitionDuration);
    const sc = r.slide && r.slide.checks;
    const slideClean = !!(sc && sc.collapse && sc.expand
      && sc.collapse.monotonic === 'yes' && sc.collapse.overshootLow === 'no' && sc.collapse.overshootHigh === 'no'
      && sc.expand.monotonic === 'yes' && sc.expand.overshootLow === 'no' && sc.expand.overshootHigh === 'no'
      && sc.collapse.durationInRange === true && sc.expand.durationInRange === true
      && sc.collapse.firstLineSpread !== null && sc.collapse.firstLineSpread <= 1
      && sc.expand.firstLineSpread !== null && sc.expand.firstLineSpread <= 1
      && sc.collapse.animations && sc.collapse.animations.some((a) => a.transitionProperty === '--script-w' && (a.transitionDuration === '0.22s' || a.computedTransitionDuration === '0.22s'))
            && sc.expand.animations && sc.expand.animations.some((a) => a.transitionProperty === '--script-w' && (a.transitionDuration === '0.22s' || a.computedTransitionDuration === '0.22s')));
    if (!slideClean) {
      slideFindings.push(r.vp + ': collapse start=' + sc.collapse.start + ' end=' + sc.collapse.end + ' max=' + sc.collapse.maxW + ' min=' + sc.collapse.minW
        + ' monotonic=' + sc.collapse.monotonic + ' overshootHigh=' + sc.collapse.overshootHigh + ' overshootLow=' + sc.collapse.overshootLow
        + ' duration=' + sc.collapse.duration + ' firstLineSpread=' + sc.collapse.firstLineSpread
        + ' | expand start=' + sc.expand.start + ' end=' + sc.expand.end + ' max=' + sc.expand.maxW + ' min=' + sc.expand.minW
        + ' monotonic=' + sc.expand.monotonic + ' overshootHigh=' + sc.expand.overshootHigh + ' overshootLow=' + sc.expand.overshootLow
        + ' duration=' + sc.expand.duration + ' firstLineSpread=' + sc.expand.firstLineSpread);
    }
    if (r.headFonts && r.headFonts.select && r.headFonts.download && r.headFonts.select !== r.headFonts.download) staticFailures.push('head-font-mismatch=' + r.headFonts.select + ' vs ' + r.headFonts.download);
    const hp = r.handleProbe;
    if (hp && hp.before && hp.steps && hp.steps.length === 6) {
      r.handleDragDelta = hp.delta;
      if (hp.steps.some((s) => s.resizing !== true)) runtimeFindings.push(r.vp + ': handle not resizing during drag');
      if (hp.steps.some((s) => s.transitionDuration !== '0s' && s.transitionDuration !== '0.000s')) runtimeFindings.push(r.vp + ': handle transition during drag=' + hp.steps.map((s) => s.transitionDuration).join(','));
      if (hp.steps.some((s) => s.animations !== 0)) runtimeFindings.push(r.vp + ': handle animation during drag=' + hp.steps.map((s) => s.animations).join(','));
      if (Math.abs(hp.delta) > 2) runtimeFindings.push(r.vp + ': handle width delta ' + hp.panelDelta + ' vs pointer ' + hp.pointerDelta + ' (off by ' + hp.delta + ')');
      const stepOff = hp.steps.map((s) => {
        if (s.panelWidth == null || hp.before.panelWidth == null) return null;
        return n(s.panelWidth - hp.before.panelWidth - (s.pointerX - hp.startPointerX));
      }).filter((v) => v !== null);
      if (stepOff.some((v) => Math.abs(v) > 2)) runtimeFindings.push(r.vp + ': handle per-step offset ' + stepOff.map((v) => v.toFixed(1)).join(','));
      if (!hp.after.saved) runtimeFindings.push(r.vp + ': handle width not saved');
      else {
        let parsed = null;
        try { parsed = JSON.parse(hp.after.saved); } catch {}
        if (!parsed || !Number.isFinite(parsed.left)) runtimeFindings.push(r.vp + ': saved widths invalid');
        else if (hp.before.saved) {
          let old = null;
          try { old = JSON.parse(hp.before.saved); } catch {}
          if (old && Math.abs(parsed.left - old.left) < 0.01) runtimeFindings.push(r.vp + ': handle drag did not change the saved width');
        }
      }
    } else runtimeFindings.push(r.vp + ': handle drag missing');
    const widths = [...(r.slide ? r.slide.collapseSamples : []), ...(r.slide ? r.slide.expandSamples : [])]
      .map((s) => s.firstLineWidth).filter((v) => typeof v === 'number');
    const spread = widths.length ? Math.round((Math.max(...widths) - Math.min(...widths)) * 10) / 10 : null;
    r.textLineWidthSpread = spread;
    if (spread === null) runtimeFindings.push(r.vp + ': text first line width missing');
    else if (spread > 1) runtimeFindings.push(r.vp + ': text first line width spread ' + spread + 'px');
    if (staticFailures.length) failures.push(r.vp + ': ' + staticFailures.join(', '));
  }
  console.log('SUMMARY ' + JSON.stringify({
    viewports: results.length,
    staticChecksPassed: failures.length === 0,
    staticFailures: failures,
    runtimeSlideClean: slideFindings.length === 0,
    slideFindings,
    runtimeClean: runtimeFindings.length === 0,
    runtimeFindings,
  }));
  if (failures.length) process.exitCode = 2;
})();