import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMixStore } from '../src/mixStore.js';
import { toSavedMix, fromSavedMix } from '../src/mixSaveModel.js';

const source = (rel) => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

const fakeRequest = (result) => ({ result, onsuccess: null, onerror: null });

// A hand-written fake shaped like the IndexedDB requests the store uses.
const fakeFactory = (initial = {}) => {
  const data = { ...initial };
  const store = {
    get: (id) => { const request = fakeRequest(data[id]); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
    put: (value, id) => { data[id] = value; const request = fakeRequest(id); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
    delete: (id) => { delete data[id]; const request = fakeRequest(undefined); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
  };
  const db = {
    objectStoreNames: { contains: (name) => name === 'mixes' },
    createObjectStore: () => ({}),
    transaction: () => {
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        objectStore: () => store,
        complete: () => { if (tx.oncomplete) tx.oncomplete(); },
        abort: () => { if (tx.onabort) tx.onabort(); },
      };
      setTimeout(() => tx.complete(), 10);
      return tx;
    },
    close: () => {},
  };
  return {
    data,
    idb: {
      open: () => {
        const request = { onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null, result: db, error: null };
        setTimeout(() => {
          if (request.onupgradeneeded) request.onupgradeneeded();
          if (request.onsuccess) request.onsuccess();
        }, 0);
        return request;
      },
    },
  };
};

const savedRecord = () => {
  const values = {
    scope: 'all',
    voiceInfo: { total: 10, rate: 24000 },
    position: 3,
    params: { musicStartSec: 0, fadeInSec: 0, fadeOutSec: 0 },
  };
  return {
    ...toSavedMix(values),
    musicFile: new Blob(['saved music']),
    hadVideo: false,
    hadEffects: false,
    pushedClips: {
      scopeValue: 'all',
      rate: 24000,
      clips: [{ index: 0, name: 'One', startSample: 0, endSample: 100, fadeInN: 0, fadeOutN: 0, text: 'hello' }],
    },
  };
};

test('a saved mix record round trips through the store with fakes', async () => {
  const { idb, data } = fakeFactory();
  const store = createMixStore(idb);
  const record = savedRecord();
  await store.put('project-1', record);
  assert.deepEqual(data['project-1'], record);
  const got = await store.get('project-1');
  assert.deepEqual(got.pushedClips, record.pushedClips);
  assert.equal(await got.musicFile.text(), 'saved music');
  assert.equal(got.version, 1);
  assert.equal(got.scope, 'all');
  assert.deepEqual(fromSavedMix(got), { scope: 'all', voiceInfo: { total: 10, rate: 24000 }, position: 3,
    params: { musicStartSec: 0, fadeInSec: 0, fadeOutSec: 0 } });
  await store.remove('project-1');
  assert.equal(await store.get('project-1'), undefined);
});

test('a failing request rejects with the exact save error', async () => {
  const { idb } = fakeFactory();
  const store = createMixStore(idb);
  const realOpen = idb.open;
  idb.open = () => {
    const request = realOpen();
    request.result.transaction = () => ({
      oncomplete: null, onerror: null, onabort: null, error: null,
      objectStore: () => ({ put: () => { const req = fakeRequest(undefined); req.error = { message: 'quota' }; setTimeout(() => req.onerror && req.onerror(), 0); return req; } }),
      complete: () => {},
    });
    return request;
  };
  await assert.rejects(() => store.put('project-1', { a: 1 }), /Could not save the mix: quota/);
});

test('an aborted write rejects with the abort reason', async () => {
  const { idb } = fakeFactory();
  const store = createMixStore(idb);
  const realOpen = idb.open;
  idb.open = () => {
    const request = realOpen();
    const original = request.result.transaction;
    request.result.transaction = () => {
      const tx = original();
      setTimeout(() => tx.abort(), 0);
      return tx;
    };
    return request;
  };
  await assert.rejects(() => store.put('project-1', { a: 1 }), /the write was aborted/);
});

test('the mixer debounces a save 800 ms after a change and flushes on unmount', () => {
  const mixer = source('src/MixerPanel.jsx');
  assert.match(mixer, /setTimeout\(\(\) => \{[\s\S]*?saveMixNow\(\);[\s\S]*?\}, 800\)/);
  assert.match(mixer, /clearTimeout\(mixSaveTimerRef.current\)/);
  assert.match(mixer, /const saveMixNow = async \(\) => \{/);
  assert.match(mixer, /prepareSave\(getMixStore\(\), id, buildSavedRecord\(\)\)/);
  assert.match(mixer, /logEvent\('Mixer saved'\)/);
  assert.match(mixer, /showStatus\(msg, true\)/);
  assert.match(mixer, /if \(voiceRef\.current\) saveMixNow\(\);/);
});

test('the mixer restores only with an empty session and applies the saved record', () => {
  const mixer = source('src/MixerPanel.jsx');
  assert.match(mixer, /if \(restoredSnapshot \|\| !projectIdRef\.current\) return undefined;/);
  assert.match(mixer, /restoreV2\(getMixStore\(\), projectIdRef\.current\)/);
  assert.match(mixer, /fromSavedMix\(raw\)/);
  assert.match(mixer, /musicFile: files\.music \|\| raw\.musicFile \|\| null/);
  assert.match(mixer, /Video and sound effects were not saved\. Choose them again\./);
  assert.match(mixer, /The audio for these clips is not available\. Generate it again\./);
  assert.match(mixer, /buildV2Record\(/);
  assert.match(mixer, /const sourceId = item\.sourceId \|\| item\.id;/);
  assert.match(mixer, /files\[sourceId\] = entry\.file;/);
});

test('the app forgets the matching mixes and passes the project and clip scope down', () => {
  const app = source('src/App.jsx');
  assert.match(app, /getMixStore\(\)\.remove\(record\.id\)/);
  assert.match(app, /getMixStore\(\)\.remove\(projectId\(cleanText\(text\)\)\)/);
  assert.match(app, /projectId=\{projectId\(cleanText\(text\)\)\}/);
  assert.match(app, /pushedClipsScope=\{pushedClips \? pushedClips\.scopeValue : null\}/);
});

test('mixStore.js has no browser globals and the mixer adds no network or counter', () => {
  const store = source('src/mixStore.js');
  const mixer = source('src/MixerPanel.jsx');
  for (const text of [store, mixer]) {
    assert.equal(/fetch\(/.test(text), false, 'no fetch');
    assert.equal(/requestSpeech/.test(text), false, 'no requestSpeech');
    assert.equal(/counter/.test(text), false, 'no counter');
  }
  for (const forbidden of ['localStorage', 'fetch(', 'requestSpeech', 'counter']) {
    assert.equal(new RegExp(forbidden.replace(/[(]/, '\\(')).test(store), false, 'mixStore.js has no ' + forbidden);
  }
});