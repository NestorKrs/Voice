import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createProgressStore } from '../src/progressStore.js';

test('initial snapshot is position 0 and duration 0, stable until set', () => {
  const store = createProgressStore();
  assert.deepEqual(store.get(), { position: 0, duration: 0 });
  assert.equal(store.get(), store.get(), 'get returns the same object until a set changes a value');
});

test('set with new values replaces the snapshot and notifies once', () => {
  const store = createProgressStore();
  const before = store.get();
  let calls = 0;
  store.subscribe(() => { calls += 1; });
  store.set({ position: 12.5, duration: 40 });
  assert.equal(calls, 1);
  assert.deepEqual(store.get(), { position: 12.5, duration: 40 });
  assert.notEqual(store.get(), before, 'a changed set replaces the snapshot object');
});

test('set with equal values notifies nobody and keeps the same snapshot object', () => {
  const store = createProgressStore();
  store.set({ position: 3, duration: 9 });
  const before = store.get();
  let calls = 0;
  store.subscribe(() => { calls += 1; });
  store.set({ position: 3, duration: 9 });
  assert.equal(calls, 0);
  assert.equal(store.get(), before);
});

test('non-finite values are ignored', () => {
  const store = createProgressStore();
  store.set({ position: 4, duration: 20 });
  const before = store.get();
  let calls = 0;
  store.subscribe(() => { calls += 1; });
  store.set({ position: NaN, duration: Infinity });
  assert.equal(calls, 0, 'a set whose values are all non-finite changes nothing');
  assert.equal(store.get(), before);
  store.set({ position: 7, duration: NaN });
  assert.equal(calls, 1, 'the finite field still updates');
  assert.deepEqual(store.get(), { position: 7, duration: 20 }, 'the non-finite field keeps its last good value');
});

test('unsubscribe stops calls, and calling it twice is harmless', () => {
  const store = createProgressStore();
  let calls = 0;
  const unsubscribe = store.subscribe(() => { calls += 1; });
  store.set({ position: 1, duration: 2 });
  assert.equal(calls, 1);
  unsubscribe();
  unsubscribe();
  store.set({ position: 2, duration: 2 });
  assert.equal(calls, 1, 'no calls after unsubscribe');
});

test('subscribing twice with the same function and unsubscribing once leaves it subscribed exactly once', () => {
  const store = createProgressStore();
  let calls = 0;
  const listener = () => { calls += 1; };
  const unsubscribeFirst = store.subscribe(listener);
  store.subscribe(listener);
  unsubscribeFirst();
  unsubscribeFirst();
  store.set({ position: 5, duration: 6 });
  assert.equal(calls, 1, 'one subscription remains, so one call per set');
});

test('two subscribers are both notified', () => {
  const store = createProgressStore();
  let first = 0;
  let second = 0;
  store.subscribe(() => { first += 1; });
  store.subscribe(() => { second += 1; });
  store.set({ position: 8, duration: 11 });
  assert.equal(first, 1);
  assert.equal(second, 1);
});

test('App writes the store on every engine report and skips setPlayerState on a position-only report', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const onChangeAt = app.indexOf('onChange: (next) => {');
  assert.notEqual(onChangeAt, -1, 'the engine onChange handler is found');
  const onChange = app.slice(onChangeAt, app.indexOf('setPlayerState(next);', onChangeAt));
  assert.ok(onChange.includes('progressStoreRef.current.set({ position: next.position, duration: next.duration });'), 'every report writes the store');
  assert.ok(onChange.includes('const positionOnly ='), 'the handler computes the position-only guard');
  assert.ok(onChange.includes('prev.duration === next.duration'), 'a duration change is not position-only');
  assert.ok(onChange.includes('if (!positionOnly)'), 'setPlayerState is skipped for a position-only report');
  assert.ok(app.includes('const progressStoreRef = useRef(null);'), 'the store lives in a ref created once');
  assert.ok(app.includes('progressStoreRef.current = createProgressStore();'), 'App creates the store once');
  assert.ok(app.includes("import { createProgressStore } from './progressStore.js';"), 'App imports the store factory');
});

test('the seek bar, its time label and the active chunk row read the store; inactive rows get no position', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const rowSource = readFileSync(new URL('../src/chunkRow.jsx', import.meta.url), 'utf8');
  const chunkList = readFileSync(new URL('../src/ChunkList.jsx', import.meta.url), 'utf8');
  const seekBarSource = readFileSync(new URL('../src/PlayerSeekBar.jsx', import.meta.url), 'utf8');
  const seekBarAt = seekBarSource.indexOf('export const PlayerSeekBar = memo(');
  assert.notEqual(seekBarAt, -1, 'PlayerSeekBar is a module-level memoized component');
  const seekBar = seekBarSource.slice(seekBarAt);
  assert.ok(seekBar.includes('useSyncExternalStore(store.subscribe, store.get, store.get)'), 'the seek bar subscribes to the store');
  assert.ok(seekBar.includes('panelActive ? panelPosition : snapshot.position'), 'the seek bar falls back to the panel transport while a panel is open');
  assert.ok(seekBar.includes('aria-label="Seek"'), 'the seek bar keeps its label');
  assert.ok(seekBar.includes('formatClock(seekPosition)'), 'the elapsed time label reads the subscribed position');

  const activeRowAt = rowSource.indexOf('export const ActiveChunkRow = memo(');
  assert.notEqual(activeRowAt, -1, 'ActiveChunkRow is a module-level memoized component');
  const activeRow = rowSource.slice(activeRowAt);
  assert.ok(activeRow.includes('useSyncExternalStore(store.subscribe, store.get, store.get)'), 'the active row subscribes to the store');
  assert.ok(activeRow.includes('live.position / live.duration * 100'), 'the active row shows the live fraction from the store');
  assert.ok(activeRow.includes('progress={progress}'), 'the active row passes the computed progress to ChunkRow');

  const mapAt = chunkList.indexOf('{chunks.map((c, i) => {');
  assert.notEqual(mapAt, -1, 'the chunk map is found');
  const inactiveProgress = chunkList.slice(mapAt, chunkList.indexOf('<ActiveChunkRow', mapAt));
  assert.ok(inactiveProgress.includes("const progress = status === 'queued' || status === 'generating'"), 'inactive rows keep the constant progress');
  assert.ok(!inactiveProgress.includes('position'), 'inactive rows receive no position');
  assert.ok(!rowSource.includes('playerState.position'), 'the active row does not read position from playerState');
  assert.ok(!rowSource.includes('playerState.duration'), 'the active row does not read duration from playerState');
  assert.ok(app.includes('const stripOptions = partOptions(chunkStatuses, playingIndex)'), 'the row follows the playing part');
});
