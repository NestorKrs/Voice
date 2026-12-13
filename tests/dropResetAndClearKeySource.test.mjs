import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

function handlerBody(name) {
  const start = source.indexOf('  const ' + name + ' =');
  assert.notEqual(start, -1, name + ' not found');
  const end = source.indexOf('\n  };', start);
  assert.notEqual(end, -1, name + ' body end not found');
  return source.slice(start, end);
}

test('handleDropFile resets lastRunChunksRef and lastPlayheadRef after cancelling the scheduler', () => {
  const body = handlerBody('handleDropFile');
  const cancel = body.indexOf('cancelScheduler();');
  assert.ok(cancel > -1, 'handleDropFile must cancel the scheduler');
  assert.ok(body.includes('lastRunChunksRef.current = null;'), 'handleDropFile must null lastRunChunksRef');
  assert.ok(body.includes('lastPlayheadRef.current = null;'), 'handleDropFile must null lastPlayheadRef');
  const chunks = body.indexOf('lastRunChunksRef.current = null;');
  const playhead = body.indexOf('lastPlayheadRef.current = null;');
  assert.ok(chunks > cancel, 'lastRunChunksRef must be reset after cancelScheduler');
  assert.ok(playhead > cancel, 'lastPlayheadRef must be reset after cancelScheduler');
});

test('handleClearKey routes through clearKeyOutcome, applies its keySet/notice, and never clears the key itself', () => {
  const body = handlerBody('handleClearKey');
  assert.ok(body.includes('clearKeyOutcome('), 'handleClearKey must use the clearKeyOutcome helper');
  assert.ok(body.includes('setKeySet(outcome.keySet)'), 'the handler must apply the outcome keySet');
  assert.ok(body.includes('setNotice(outcome.notice)'), 'the handler must apply the outcome notice');
  assert.ok(!body.includes('setKeySet(false)'), 'the handler must not clear the key itself');
  assert.ok(!body.includes('keyInput'), 'the clear-key path must not read or log the key');
  assert.ok(body.includes("logEvent('Clear key failed')"), 'the failure must still be logged without the key');
  // The exact failure notice and the key-set outcome are proven behaviorally in
  // tests/clearKeyOutcome.test.mjs, not duplicated here.
});