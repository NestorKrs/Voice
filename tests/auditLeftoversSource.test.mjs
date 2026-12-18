import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, '../src/App.jsx'), 'utf8');
const apiKeyCard = readFileSync(join(here, '../src/ApiKeyCard.jsx'), 'utf8');
const textIconRow = readFileSync(join(here, '../src/TextIconRow.jsx'), 'utf8');
const playerBar = readFileSync(join(here, '../src/PlayerBar.jsx'), 'utf8');
const engine = readFileSync(join(here, '../src/playerEngine.js'), 'utf8');
const speech = readFileSync(join(here, '../src/speechClient.js'), 'utf8');

test('3a handleReadSelection revokes the blob URL when play throws', () => {
  const start = app.indexOf('  const handleReadSelection =');
  assert.notEqual(start, -1, 'handleReadSelection not found');
  const end = app.indexOf('\n  };', start);
  const body = app.slice(start, end);
  const catchAt = body.indexOf('catch (playErr)');
  assert.notEqual(catchAt, -1, 'play catch not found');
  const catchBlock = body.slice(catchAt, catchAt + 200);
  assert.ok(catchBlock.includes('URL.revokeObjectURL(url)'), 'catch must revoke the url');
  assert.ok(catchBlock.includes('throw playErr'), 'catch must rethrow');
});

test('3b the text-save effect reports a failure once via a ref', () => {
  const start = app.indexOf('if (storage) {');
  assert.notEqual(start, -1, 'storage save block not found');
  const block = app.slice(start, start + 400);
  assert.ok(block.includes('saveText(storage, text)'), 'must call saveText');
  assert.ok(block.includes('textSaveFailedRef.current'), 'must use the ref');
  assert.ok(block.includes('Could not save the text in this browser (storage full or blocked).'), 'must show the exact reason');
  assert.ok(block.includes('setNotice(msg)'), 'must set the notice');
  assert.ok(block.includes('logEvent(msg)'), 'must log the event');
});

test('3c the API key input and the footer icon buttons have aria-labels, and Narrate appears once', () => {
  assert.ok(apiKeyCard.includes('className="api-key-input" type="password"') && apiKeyCard.includes('aria-label="API key"'), 'API key input needs aria-label');
  assert.ok(app.includes('title="Load file (.txt .md)" aria-label="Load file"'), 'Load button needs aria-label');
  assert.ok(app.includes('title="Clear text" aria-label="Clear text"'), 'Clear button needs aria-label');
  assert.equal(playerBar.split('<span className="start-label">Narrate</span>').length - 1, 1, 'exactly one Narrate label, in the player bar');
  assert.ok(!textIconRow.includes('start-label'), 'TextIconRow must not render the start button');
});

test('3d playerEngine play collapses the duplicate if/else and drops the leftover comment', () => {
  assert.ok(!engine.includes('// fix play\'s reduce duplicate'), 'leftover fix comment must be gone');
  assert.ok(!engine.includes('/* still maybe */'), 'empty if block must be gone');
  const start = engine.indexOf('    play() {');
  assert.notEqual(start, -1, 'play not found');
  const body = engine.slice(start, start + 300);
  assert.ok(!body.includes("if (state.status === 'finished')"), 'duplicate if/else must be gone');
  assert.ok(body.includes("state = reduce(state, { type: 'PLAY' });"), 'play must still reduce PLAY');
});

test('3e speechClient error result carries resetAt unchanged', () => {
  assert.ok(!speech.includes('resetAt: resetAt'), 'must not use a bare resetAt');
  assert.ok(speech.includes('message: err.message, resetAt: err.resetAt }'), 'must return the classified resetAt');
});