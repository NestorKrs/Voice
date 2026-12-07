import test from 'node:test';
import assert from 'node:assert/strict';

import { canRedo, canUndo, createHistory, push, redo, undo } from '../src/mixHistory.js';

test('createHistory starts with an empty past and future', () => {
  assert.deepEqual(createHistory({ a: 1 }), { present: { a: 1 }, past: [], future: [] });
});

test('push moves the old present into the past', () => {
  const next = push(createHistory({ a: 1 }), { a: 2 });
  assert.deepEqual(next.present, { a: 2 });
  assert.deepEqual(next.past, [{ a: 1 }]);
  assert.deepEqual(next.future, []);
});

test('undo restores the previous state into the future', () => {
  const once = push(createHistory({ a: 1 }), { a: 2 });
  const back = undo(once);
  assert.deepEqual(back.present, { a: 1 });
  assert.deepEqual(back.future, [{ a: 2 }]);
});

test('redo returns to the undone state', () => {
  const once = push(createHistory({ a: 1 }), { a: 2 });
  assert.deepEqual(redo(undo(once)).present, { a: 2 });
});

test('undo then push clears the future', () => {
  const once = push(createHistory({ a: 1 }), { a: 2 });
  const next = push(undo(once), { a: 3 });
  assert.deepEqual(next.present, { a: 3 });
  assert.deepEqual(next.future, []);
});

test('pushing an equal state returns the identical object', () => {
  const history = createHistory({ a: 1 });
  assert.equal(push(history, { a: 1 }), history);
});

test('undo on a fresh history returns the identical object', () => {
  const history = createHistory({ a: 1 });
  assert.equal(undo(history), history);
  assert.equal(canUndo(history), false);
});

test('redo on a fresh history returns the identical object', () => {
  const history = createHistory({ a: 1 });
  assert.equal(redo(history), history);
  assert.equal(canRedo(history), false);
});

test('105 pushes keep exactly 100 past entries and drop the oldest', () => {
  let history = createHistory({ n: 0 });
  for (let i = 1; i <= 105; i += 1) history = push(history, { n: i });
  assert.equal(history.past.length, 100);
  assert.deepEqual(history.past[0], { n: 5 });
  assert.deepEqual(history.present, { n: 105 });
});

test('the input history object is never changed', () => {
  const history = createHistory({ a: 1 });
  const deepFreeze = (value) => {
    Object.freeze(value);
    Object.values(value).forEach((child) => {
      if (child && typeof child === 'object') deepFreeze(child);
    });
    return value;
  };
  deepFreeze(history);
  const next = push(history, { a: 2 });
  deepFreeze(next);
  assert.deepEqual(undo(next).present, { a: 1 });
  assert.deepEqual(redo(undo(next)).present, { a: 2 });
  assert.equal(canUndo(next), true);
});