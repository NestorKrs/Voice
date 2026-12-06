import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayerEngine } from '../src/playerEngine.js';
import { createInitialState } from '../src/playerCore.js';

const tick = () => new Promise((r) => setTimeout(r, 10));

function fakeAudio() {
  return {
    paused: true,
    currentTime: 0,
    duration: 1,
    src: '',
    volume: 1,
    playbackRate: 1,
    addEventListener() {},
    removeEventListener() {},
    play() { this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; },
  };
}

function setup() {
  const audios = [];
  const revoked = [];
  let source = 1;
  const engine = createPlayerEngine({
    getBytes: async (index) => new Uint8Array([source, index]),
    createAudio: () => { const a = fakeAudio(); audios.push(a); return a; },
    makeUrl: (bytes) => 'url:' + bytes[0] + ':' + bytes[1],
    revokeUrl: (u) => revoked.push(u),
  });
  return { engine, audios, revoked, setSource: (n) => { source = n; } };
}

test('a fresh engine reports the initial state', () => {
  const t = setup();
  const st = t.engine.getState();
  const initial = createInitialState({ total: 0 });
  for (const key of Object.keys(initial)) {
    assert.equal(st[key], initial[key], `state.${key}`);
  }
  assert.equal(st.volume, 0.8);
  assert.equal(st.position, 0);
  assert.equal(st.buffering, false);
});

test('play loads the first chunk into the active slot', async () => {
  const t = setup();
  t.engine.setTotal(3);
  t.engine.play();
  await tick();
  assert.equal(t.audios[0].src, 'url:1:0');
  assert.equal(t.engine.getState().status, 'playing');
  assert.equal(t.audios[0].paused, false);
});