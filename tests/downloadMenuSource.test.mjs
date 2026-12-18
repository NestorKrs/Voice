import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const menu = readFileSync(new URL('../src/DownloadMenu.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const ruleLines = (selector) => css.split('\n').filter((line) => line.trim().startsWith(selector + ' {'));

test('DownloadMenu keeps its open state in the component and has no side effects', () => {
  assert.ok(menu.includes('export default function DownloadMenu'), 'default export');
  assert.ok(menu.includes('const [open, setOpen] = useState(false);'), 'local open state');
  assert.ok(menu.includes('aria-haspopup="menu"'), 'haspopup');
  assert.ok(menu.includes('aria-expanded={open}'), 'expanded');
  for (const token of ['addEventListener', 'fetch(', 'localStorage', 'requestSpeech', 'useEffect']) {
    assert.ok(!menu.includes(token), 'no ' + token);
  }
});

test('DownloadMenu closes on Escape on the wrapper and on a blur outside it', () => {
  assert.ok(menu.includes('onKeyDown'), 'keydown handler');
  assert.ok(menu.includes("e.key === 'Escape'"), 'Escape closes');
  assert.ok(menu.includes('onBlur'), 'blur handler');
  assert.ok(menu.includes('e.currentTarget.contains(e.relatedTarget)'), 'blur checks relatedTarget');
});

test('the popup is a role=menu inside the wrapper that opens upward and right-aligned', () => {
  const wrapperOpen = menu.indexOf('className="download-menu"');
  const popOpen = menu.indexOf('className="download-menu-pop"');
  assert.ok(wrapperOpen > -1, 'wrapper');
  assert.ok(popOpen > wrapperOpen, 'popup opens inside the wrapper');
  const popClose = menu.indexOf('</div>', popOpen);
  assert.ok(popClose > popOpen, 'popup opens');
  const wrapperClose = menu.indexOf('</div>', popClose + 1);
  assert.ok(wrapperClose > popClose, 'wrapper closes after the popup');
  assert.ok(css.includes('position: absolute'), 'popup positioned');
  assert.ok(css.includes('bottom: 100%'), 'opens upward');
  assert.ok(css.includes('right: 0'), 'right aligned');
});

test('DownloadMenu renders one role=menuitem button per item with key, label, disabled and title', () => {
  assert.ok(menu.includes('role="menuitem"'), 'item role');
  assert.ok(menu.includes('key={item.key}'), 'key');
  assert.ok(menu.includes('{item.label}'), 'label');
  assert.ok(menu.includes('disabled={item.disabled}'), 'disabled');
  assert.ok(menu.includes('title={item.title}'), 'title');
  assert.ok(menu.includes('if (!item.disabled) item.onClick();'), 'enabled item clicks');
});

test('App.css defines each menu and chip rule once', () => {
  const selectors = [
    '.download-menu',
    '.download-menu-btn',
    '.download-menu-pop',
    '.download-menu-pop > button',
    '.chunk-failure',
    '.chunk-failure > span',
    '.chunk-seg-part',
    '.chunk-seg-number',
    '.chunk-seg-none',
  ];
  for (const selector of selectors) {
    assert.equal(ruleLines(selector).length, 1, selector + ' appears once');
  }
  assert.ok(css.includes('min-width: 160px'), 'popup min width');
  assert.ok(css.includes('var(--line-strong, #363c45)'), 'popup border colour');
  assert.ok(css.includes('var(--pop, 0 8px 24px rgba(0,0,0,0.45))'), 'popup shadow');
});