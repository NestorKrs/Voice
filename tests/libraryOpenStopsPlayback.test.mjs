import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('opening the tag library stops playback so Insert is enabled', () => {
  const btnAt = app.indexOf('library-btn');
  assert.ok(btnAt >= 0, 'library button exists');
  const btn = app.slice(btnAt, app.indexOf('</button>', btnAt));
  assert.ok(/const opened = !libraryOpen;/.test(btn), 'button toggles the library');
  assert.ok(/if \(opened && \(playerState\.status === 'playing' \|\| playerState\.status === 'paused'\)\) handlePlayerStop\(\);/.test(btn), 'opening while playing or paused stops playback');
});

test('starting reading closes the tag library', () => {
  const startAt = app.indexOf('const handleStart = async () => {');
  assert.ok(startAt >= 0, 'handleStart exists');
  const start = app.slice(startAt, startAt + 200);
  assert.ok(/if \(libraryOpen\) setLibraryOpen\(false\);/.test(start), 'handleStart closes the library first');
});

test('the library stops playback while it is open and reading', () => {
  const effect = `  useEffect(() => {
    if (!libraryOpen) return undefined;
    if (playerState.status !== 'playing' && playerState.status !== 'paused') return undefined;
    handlePlayerStop();
    return undefined;
  }, [libraryOpen, playerState.status, handlePlayerStop]);`;
  assert.ok(app.includes(effect), 'library-open effect stops playing or paused playback');
});