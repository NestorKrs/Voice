import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PROJECTS,
  projectId,
  projectTitle,
  makeRecord,
  upsertRecord,
  touchRecord,
  removeRecord,
  normalizeList,
  formatDate,
} from '../src/projectHistory.js';

const base = (text, now) => makeRecord({ text, provider: 'fish', voice: 'Alice', chunkSize: 2000, now });

test('MAX_PROJECTS is fifteen', () => {
  assert.equal(MAX_PROJECTS, 15);
});

test('projectId is deterministic and ignores extra whitespace', () => {
  assert.equal(projectId('alpha beta gamma'), '34b83ade-g');
  assert.equal(projectId('alpha   beta  gamma'), '34b83ade-g');
  assert.equal(projectId(' alpha beta gamma '), '34b83ade-g');
  assert.equal(projectId('alpha\tbeta  gamma'), '34b83ade-g');
});

test('projectId changes with the text', () => {
  assert.equal(projectId('alpha beta delta'), 'a76b39cd-g');
  assert.notEqual(projectId('alpha beta gamma'), projectId('alpha beta delta'));
  assert.equal(projectId('hello world'), 'd58b3fa7-b');
});

test('projectTitle takes the first eight words', () => {
  assert.equal(projectTitle('one two three four five six seven eight nine ten'), 'one two three four five six seven eight');
  assert.equal(projectTitle('hi there'), 'hi there');
});

test('projectTitle cuts at sixty characters with an ellipsis', () => {
  const title = projectTitle('aaaaaaaaaa bbbbbbbbbb cccccccccc dddddddddd eeeeeeeeee ffffffffff gggggggggg hhhhhhhhhh iiiiiiiiii');
  assert.equal(title, 'aaaaaaaaaa bbbbbbbbbb cccccccccc dddddddddd eeeeeeeeee ffff…');
  assert.equal(title.length, 60);
});

test('projectTitle of empty text is Untitled', () => {
  assert.equal(projectTitle(''), 'Untitled');
  assert.equal(projectTitle('   \n '), 'Untitled');
});

test('makeRecord builds the full shape from injected values', () => {
  assert.deepEqual(base('hello world', 1000), {
    id: 'd58b3fa7-b',
    title: 'hello world',
    text: 'hello world',
    provider: 'fish',
    voice: 'Alice',
    chunkSize: 2000,
    chars: 11,
    savedAt: 1000,
    lastUsedAt: 1000,
  });
});

test('makeRecord coerces optional fields and rejects empty text', () => {
  const record = makeRecord({ text: 'hi', provider: 7, voice: null, chunkSize: -3, now: 5 });
  assert.equal(record.provider, '');
  assert.equal(record.voice, '');
  assert.equal(record.chunkSize, 0);
  assert.throws(() => makeRecord({ text: '   ', provider: 'fish', voice: '', chunkSize: 2000, now: 5 }), { message: 'empty text' });
});

test('upsert adds a record and sorts newest first', () => {
  const a = base('alpha beta gamma', 100);
  const b = base('alpha beta delta', 200);
  const first = upsertRecord([], a);
  assert.deepEqual(first, { list: [a], evicted: [] });
  const second = upsertRecord(first.list, b);
  assert.deepEqual(second.list.map((r) => r.id), [b.id, a.id]);
  assert.deepEqual(second.evicted, []);
});

test('upsert replaces the same id, keeping savedAt and taking new fields', () => {
  const old = base('alpha beta gamma', 100);
  const next = { ...base('alpha beta gamma', 900), provider: 'heygen', voice: 'Bob', chunkSize: 1200 };
  const result = upsertRecord([old], next);
  assert.equal(result.list.length, 1);
  assert.deepEqual(result.list[0], { ...next, id: old.id, savedAt: 100 });
  assert.equal(old.lastUsedAt, 100);
  assert.equal(old.provider, 'fish');
});

test('upsert treats a same id with different text as a collision and appends -2', () => {
  const old = base('alpha beta gamma', 100);
  const other = base('alpha beta delta', 200);
  const result = upsertRecord([old], other, old.id);
  assert.equal(result.list.length, 2);
  assert.equal(result.list[0].id, old.id + '-2');
  assert.equal(result.list[0].text, other.text);
  assert.equal(result.list[1].id, old.id);
  assert.equal(result.list[1].savedAt, 100);
});

test('upsert evicts the oldest beyond fifteen and leaves the input alone', () => {
  const items = Array.from({ length: 16 }, (_, i) => base('project ' + (i + 1), (i + 1) * 100));
  const input = items.slice(0, 15);
  const before = JSON.stringify(input);
  const result = upsertRecord(input, items[15]);
  assert.equal(result.list.length, 15);
  assert.deepEqual(result.evicted, [{ id: items[0].id, title: 'project 1' }]);
  assert.equal(result.list.some((r) => r.id === items[0].id), false);
  assert.equal(result.list[0].id, items[15].id);
  assert.equal(JSON.stringify(input), before);
});

test('touchRecord updates lastUsedAt, re-sorts and ignores unknown ids', () => {
  const a = base('alpha beta gamma', 100);
  const b = base('alpha beta delta', 200);
  const list = [a, b];
  const touched = touchRecord(list, a.id, 500);
  assert.deepEqual(touched.map((r) => r.id), [a.id, b.id]);
  assert.equal(touched[0].lastUsedAt, 500);
  assert.equal(a.lastUsedAt, 100);
  assert.strictEqual(touchRecord(list, 'missing', 900), list);
});

test('removeRecord drops one id without mutating the input', () => {
  const a = base('alpha beta gamma', 100);
  const b = base('alpha beta delta', 200);
  const list = [a, b];
  assert.deepEqual(removeRecord(list, a.id), [b]);
  assert.deepEqual(list, [a, b]);
  assert.deepEqual(removeRecord(list, 'missing'), [a, b]);
});

test('normalizeList drops invalid records and truncates to fifteen', () => {
  const good = base('hello world', 100);
  const partial = { id: 'x', title: 'X' };
  const badNumber = { ...good, chunkSize: NaN };
  assert.deepEqual(normalizeList([null, partial, good, badNumber]), [good]);
  assert.deepEqual(normalizeList('nope'), []);
  const many = Array.from({ length: 17 }, (_, i) => ({ ...good, id: 'id' + i }));
  assert.equal(normalizeList(many).length, 15);
  assert.equal(normalizeList(many)[14].id, 'id14');
});

test('formatDate uses local fields and rejects invalid input', () => {
  assert.equal(formatDate(new Date(2026, 10, 30, 9, 5).getTime()), '2026-11-30 09:05');
  assert.equal(formatDate('123'), '-');
  assert.equal(formatDate(NaN), '-');
  assert.equal(formatDate(1e20), '-');
});
