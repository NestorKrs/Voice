import test from 'node:test';
import assert from 'node:assert/strict';
import { nodeId, parentOf, toggleExpanded, flattenRows, keyAction, typeJump } from '../src/mixBrowseTree.js';

const deepFreeze = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(deepFreeze); Object.freeze(v); } return v; };
const L = () => deepFreeze({
  '': [
    { name: 'Music', kind: 'directory' },
    { name: 'SFX', kind: 'directory' },
    { name: 'b.wav', kind: 'file' },
    { name: 'a.mp3', kind: 'file' },
    { name: 'note.txt', kind: 'file' },
  ],
  Music: [
    { name: 'Ambient', kind: 'directory' },
    { name: 'x.ogg', kind: 'file' },
  ],
});

test('tree 1: nodeId, parentOf, toggleExpanded', () => {
  assert.equal(nodeId('', 'a'), 'a');
  assert.equal(nodeId('Music', 'x.ogg'), 'Music/x.ogg');
  assert.equal(parentOf('Music/Ambient'), 'Music');
  assert.equal(parentOf('Music'), '');
  assert.deepEqual(toggleExpanded([], 'a'), ['a']);
  assert.deepEqual(toggleExpanded(['a', 'b'], 'a'), ['b']);
  const input = deepFreeze(['a', 'b']);
  toggleExpanded(input, 'a');
  assert.deepEqual(input, ['a', 'b']);
});

test('tree 2: collapsed root rows', () => {
  const rows = flattenRows({ loaded: L(), expanded: [], query: '' });
  assert.deepEqual(rows.map((r) => r.id), ['Music', 'SFX', 'a.mp3', 'b.wav']);
  assert.ok(rows.every((r) => r.depth === 0));
  assert.equal(rows[0].expanded, false); assert.equal(rows[0].loaded, true);
  assert.equal(rows[1].expanded, false); assert.equal(rows[1].loaded, false);
});

test('tree 3: expanded Music', () => {
  const rows = flattenRows({ loaded: L(), expanded: ['Music'], query: '' });
  assert.deepEqual(rows.map((r) => r.id), ['Music', 'Music/Ambient', 'Music/x.ogg', 'SFX', 'a.mp3', 'b.wav']);
  assert.deepEqual(rows.map((r) => r.depth), [0, 1, 1, 0, 0, 0]);
  assert.equal(rows[0].expanded, true);
  assert.equal(rows[1].expanded, false); assert.equal(rows[1].loaded, false);
});

test('tree 4: loading and empty rows', () => {
  const rows = flattenRows({ loaded: L(), expanded: ['SFX'], query: '' });
  assert.deepEqual(rows.map((r) => r.id), ['Music', 'SFX', 'SFX#loading', 'a.mp3', 'b.wav']);
  assert.equal(rows[2].depth, 1); assert.equal(rows[2].kind, 'loading');
  const loaded2 = { ...L(), SFX: [] };
  // L() deep-frozen copy spread is unfrozen top-level; freeze again not needed for read
  const rows2 = flattenRows({ loaded: loaded2, expanded: ['SFX'], query: '' });
  assert.equal(rows2[2].id, 'SFX#empty'); assert.equal(rows2[2].kind, 'empty');
});

test('tree 5: query mode', () => {
  const qx = flattenRows({ loaded: L(), expanded: [], query: 'x' });
  // Rule-consistent: SFX also shows because its own name contains 'x'.
  assert.deepEqual(qx.map((r) => r.id), ['Music', 'Music/x.ogg', 'SFX']);
  assert.equal(qx[0].expanded, true);
  const qamb = flattenRows({ loaded: L(), expanded: [], query: 'AMB' });
  assert.deepEqual(qamb.map((r) => r.id), ['Music', 'Music/Ambient']);
  assert.equal(qamb[1].expanded, false);
  assert.deepEqual(flattenRows({ loaded: L(), expanded: [], query: 'zzz' }), []);
});

test('tree 6: cap and more row', () => {
  const files = Array.from({ length: 502 }, (_, i) => ({ name: 'f' + String(i).padStart(3, '0') + '.mp3', kind: 'file' }));
  const rows = flattenRows({ loaded: { '': files }, expanded: [], query: '' });
  assert.equal(rows.length, 501);
  assert.deepEqual(rows[500], { id: '#more', name: '2 more not shown. Use the filter.', kind: 'more', depth: 0, expanded: false, loaded: false, hidden: 2 });
});

test('missing root returns []', () => {
  assert.deepEqual(flattenRows({ loaded: {}, expanded: [], query: '' }), []);
  assert.deepEqual(flattenRows({ loaded: {}, expanded: [], query: 'x' }), []);
});

test('key 1: keyboard actions on tree 3 rows', () => {
  const rows = flattenRows({ loaded: L(), expanded: ['Music'], query: '' });
  assert.deepEqual(keyAction(rows, 0, 'ArrowDown'), { focus: 1 });
  assert.deepEqual(keyAction(rows, 0, 'ArrowUp'), { focus: 0 });
  assert.deepEqual(keyAction(rows, 0, 'ArrowRight'), { focus: 1 });
  assert.deepEqual(keyAction(rows, 1, 'ArrowRight'), { expand: 'Music/Ambient' });
  assert.deepEqual(keyAction(rows, 0, 'ArrowLeft'), { collapse: 'Music' });
  assert.deepEqual(keyAction(rows, 2, 'ArrowLeft'), { focus: 0 });
  assert.equal(keyAction(rows, 4, 'ArrowLeft'), null);
  assert.equal(keyAction(rows, 4, 'ArrowRight'), null);
  assert.deepEqual(keyAction(rows, 2, 'End'), { focus: 5 });
  assert.deepEqual(keyAction(rows, 3, 'Home'), { focus: 0 });
  assert.deepEqual(keyAction(rows, 5, 'ArrowDown'), { focus: 5 });
  assert.equal(keyAction(rows, 99, 'ArrowDown'), null);
  assert.equal(keyAction(rows, 0, 'x'), null);
});

test('key 2: loading row skipped', () => {
  const rows = flattenRows({ loaded: L(), expanded: ['SFX'], query: '' });
  assert.deepEqual(keyAction(rows, 1, 'ArrowDown'), { focus: 3 });
  assert.equal(keyAction(rows, 1, 'ArrowRight'), null);
});

test('inputs frozen and unchanged', () => {
  const loaded = L();
  const expanded = deepFreeze(['Music']);
  const before = JSON.stringify(loaded);
  flattenRows({ loaded, expanded, query: '' });
  flattenRows({ loaded, expanded, query: 'x' });
  assert.equal(JSON.stringify(loaded), before);
  assert.deepEqual(expanded, ['Music']);
});

test('typeJump finds next matching focusable row, wrapping', () => {
  const rows = flattenRows({ loaded: L(), expanded: ['Music'], query: '' });
  assert.deepEqual(typeJump(rows, 0, 'a'), { focus: 1 });
  assert.deepEqual(typeJump(rows, 1, 'a'), { focus: 4 });
  assert.deepEqual(typeJump(rows, 4, 'mu'), { focus: 0 });
  assert.deepEqual(typeJump(rows, 0, 'S'), { focus: 3 });
  assert.equal(typeJump(rows, 0, 'zzz'), null);
  assert.equal(typeJump(rows, 0, ''), null);
});
