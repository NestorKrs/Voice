import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { SHORTCUT_GROUPS, groupsFor, allShortcuts } from '../src/shortcuts.js';

const GROUP_ORDER = ['general', 'text', 'editor', 'mixer'];
const GROUP_TITLES = { general: 'General', text: 'Text box', editor: 'Clip editor', mixer: 'Mixer' };

test('group ids, order and titles are fixed', () => {
  assert.deepEqual(SHORTCUT_GROUPS.map((g) => g.id), GROUP_ORDER);
  for (const group of SHORTCUT_GROUPS) {
    assert.equal(group.title, GROUP_TITLES[group.id]);
  }
});

test('every item id is unique and kebab-case', () => {
  const ids = allShortcuts().map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
});

test('every item has non-empty string keys and a short text', () => {
  for (const item of allShortcuts()) {
    assert.ok(Array.isArray(item.keys) && item.keys.length > 0, item.id);
    for (const key of item.keys) {
      assert.equal(typeof key, 'string');
      assert.ok(key.length > 0, item.id);
    }
    assert.equal(typeof item.text, 'string');
    assert.ok(item.text.length <= 70, `${item.id} text too long: ${item.text.length}`);
    assert.ok(!item.text.endsWith('.'), `${item.id} text ends with a period`);
  }
});

test('groupsFor puts the matching group first with current true only there', () => {
  for (const view of ['general', 'text', 'editor', 'mixer']) {
    const groups = groupsFor(view);
    assert.equal(groups[0].id, view);
    assert.equal(groups[0].current, true);
    assert.ok(groups.slice(1).every((g) => g.current === false));
    assert.deepEqual(groups.map((g) => g.id), [view, ...GROUP_ORDER.filter((id) => id !== view)]);
  }
});

test('groupsFor treats an unknown view as general', () => {
  const groups = groupsFor('nonsense');
  assert.equal(groups[0].id, 'general');
  assert.equal(groups[0].current, true);
  assert.ok(groups.slice(1).every((g) => g.current === false));
});

test('groupsFor does not mutate SHORTCUT_GROUPS', () => {
  const before = JSON.stringify(SHORTCUT_GROUPS);
  groupsFor('editor');
  groupsFor('mixer');
  groupsFor('text');
  groupsFor('unknown');
  assert.equal(JSON.stringify(SHORTCUT_GROUPS), before);
});

test('allShortcuts length equals the sum of the groups and carries the group id', () => {
  const sum = SHORTCUT_GROUPS.reduce((n, g) => n + g.items.length, 0);
  const flat = allShortcuts();
  assert.equal(flat.length, sum);
  for (const item of flat) {
    assert.ok(GROUP_ORDER.includes(item.group), `${item.id} has a bad group`);
  }
});

test('every listed token really exists in its named source file', () => {
  for (const item of allShortcuts()) {
    const source = readFileSync(new URL('../' + item.file, import.meta.url), 'utf8');
    assert.ok(source.includes(item.token), `${item.id}: token not found in ${item.file}`);
  }
});