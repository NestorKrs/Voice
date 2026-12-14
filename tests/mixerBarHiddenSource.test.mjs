import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appJsx = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const appCss = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const playerBar = readFileSync(new URL('../src/PlayerBar.jsx', import.meta.url), 'utf8');

test('App.jsx root className includes mixer-mode tied to mixerOpen', () => {
  const classNameMatch = appJsx.match(/className=\{`app[^`]*\$\{mixerOpen \? "mixer-mode" : ""\}/);
  assert.ok(classNameMatch, 'root className must contain ${mixerOpen ? "mixer-mode" : ""}');
});

test('App.css has no rule that hides .playerbar under .app.mixer-mode', () => {
  const hiding = appCss.split('\n').filter((l) => l.includes('.app.mixer-mode') && l.includes('.playerbar'));
  assert.equal(hiding.length, 0, 'no mixer-mode rule may target .playerbar: ' + hiding.join(' | '));
});

test('App.css hides the Start Reading button under .app.mixer-mode before the phone block', () => {
  const phoneMediaIdx = appCss.indexOf('@media (max-width: 768px)');
  assert.ok(phoneMediaIdx >= 0, 'phone media block must exist');
  const mixerRule = '.app.mixer-mode .start-bar-btn { display: none; }';
  const mixerRuleIdx = appCss.indexOf(mixerRule);
  assert.ok(mixerRuleIdx >= 0, 'mixer-mode start-bar-btn rule must exist');
  assert.ok(mixerRuleIdx < phoneMediaIdx, 'mixer-mode rule must be before phone media block');
});

test('Playerbar is inside the footer and Start Reading is inside playerbar (source scan)', () => {
  assert.ok(playerBar.includes('className="start-btn start-bar-btn"'), 'Start Reading button must have start-bar-btn class');
  const footerIdx = playerBar.indexOf('<footer className="playerbar">');
  const startBtnIdx = playerBar.indexOf('className="start-btn start-bar-btn"');
  assert.ok(footerIdx >= 0, 'footer.playerbar must exist');
  assert.ok(startBtnIdx > footerIdx, 'Start Reading button must be after footer.playerbar opening');
  const footerCloseIdx = playerBar.indexOf('</footer>', footerIdx);
  assert.ok(startBtnIdx < footerCloseIdx, 'Start Reading button must be inside footer.playerbar');
});