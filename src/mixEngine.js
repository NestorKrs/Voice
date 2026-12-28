// Live mix engine over an AudioContext-like object. One shared plan
// (src/mixClipPlan.js) built from the clips and tracks drives the graph; the
// same plan and the same fade/crossfade rules as the export render the audio.
// No music/sfx split: every clip, including the music, is scheduled on one bus.

import { buildClipPlan } from './mixClipPlan.js';
import { sfxSchedule } from './mixSfxPlan.js';
import { sliceTrim } from './mixTrim.js';

function stopSource(source) {
  if (!source) return;
  source.onended = null;
  source.stop();
  source.disconnect?.();
}

export function createMixEngine({ createContext }) {
  let ctx = null;
  let voiceGain = null;
  let bus = null;
  let master = null;
  let limiter = null;

  let voiceBuffer = null;
  let durationSec = 0;

  let status = 'idle';
  let position = 0;
  let plan = null;
  let inputs = [];
  let inputById = new Map();
  let bufferCache = new Map();
  let activeSources = [];
  let lastSignature = '';
  const envIds = new Map();
  const envId = (env) => {
    if (!env) return '';
    if (!envIds.has(env)) envIds.set(env, envIds.size + 1);
    return envIds.get(env);
  };

  let voiceSource = null;
  let voiceRate = 0, closed = false;
  let startedAt = 0;
  let startPos = 0;
  let onEnd = null;

  function buildGraph() {
    voiceGain = ctx.createGain();
    master = ctx.createGain();
    master.gain.value = 1;
    voiceGain.connect(master);
    // Approximation of the export limiter: keeps the live preview from clipping where the export clamps at 0.99.
    if (typeof ctx.createDynamicsCompressor === 'function') {
      limiter = ctx.createDynamicsCompressor();
      if (limiter.threshold) limiter.threshold.value = -1;
      if (limiter.knee) limiter.knee.value = 0;
      if (limiter.ratio) limiter.ratio.value = 20;
      if (limiter.attack) limiter.attack.value = 0.003;
      if (limiter.release) limiter.release.value = 0.1;
      master.connect(limiter);
      limiter.connect(ctx.destination);
    } else {
      master.connect(ctx.destination);
    }
  }

  function load({ voice, rate: sampleRate } = {}) {
    stopSource(voiceSource);
    voiceSource = null;
    stopSources();

    if (!ctx) ctx = createContext();
    buildGraph();
    closed = false; voiceRate = Number.isFinite(sampleRate) ? sampleRate : 0;

    const voiceArray = voice || new Float32Array(0);
    const voiceLength = voiceArray.length;
    voiceBuffer = ctx.createBuffer(1, voiceLength, sampleRate);
    if (voiceLength > 0) voiceBuffer.copyToChannel(voiceArray, 0);

    durationSec = voiceLength / sampleRate;
    position = 0;
    status = 'idle';
    plan = null;
    inputs = [];
    inputById = new Map();
    bufferCache = new Map();
    lastSignature = '';
    envIds.clear();
  }

  function ensureBus() {
    if (!ctx || !master) return null;
    if (bus) return bus;
    bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(master);
    return bus;
  }

  function stopSources(onlyIds) {
    const keep = [];
    for (const item of activeSources) {
      if (onlyIds && !onlyIds.has(item.id)) { keep.push(item); continue; }
      if (item.source) stopSource(item.source);
      if (item.gain) item.gain.disconnect?.();
    }
    activeSources = onlyIds ? keep : [];
  }

  // One buffer per clip id + trim: a gain or fade change keeps the same
  // buffer identity, a trim change rebuilds only that clip.
  function bufferFor(item) {
    const key = item.id + ':' + item.trimStartSec + ':' + item.trimEndSec + ':' + voiceRate;
    const hit = bufferCache.get(key);
    if (hit) return hit;
    const channels = (item.channels || []).map((channel) => sliceTrim(
      channel,
      voiceRate,
      Number.isFinite(item.trimStartSec) ? item.trimStartSec : 0,
      Number.isFinite(item.trimEndSec) ? item.trimEndSec : (Number.isFinite(item.fullSec) ? item.fullSec : channel.length / voiceRate),
    ));
    if (!channels[0] || channels[0].length === 0) return null;
    const buffer = ctx.createBuffer(channels.length, channels[0].length, voiceRate);
    channels.forEach((channel, index) => buffer.copyToChannel(channel, index));
    const entry = { buffer, lengthSamples: channels[0].length };
    bufferCache.set(key, entry);
    return entry;
  }

  function rebuildInputs(items) {
    const next = [];
    for (const item of items || []) {
      if (!item || !item.id) continue;
      if (item.rate && item.rate !== voiceRate) continue;
      const stored = bufferFor(item);
      if (!stored) continue;
      const input = {
        id: item.id,
        lengthSamples: stored.lengthSamples,
        buffer: stored.buffer,
        startSec: item.startSec,
        offsetSec: item.startSec,
        effectiveGain: item.effectiveGain,
        gain: item.effectiveGain,
        track: item.track,
        fadeInSec: item.fadeInSec,
        fadeOutSec: item.fadeOutSec,
        loop: item.loop,
        duckEnv: item.duckEnv || null,
      };
      next.push(input);
      inputById.set(input.id, input);
    }
    inputs = next;
    return next;
  }

  function scheduleClips(positionSec, onlyIds, gainOnly) {
    stopSources(onlyIds ? new Set([...onlyIds].filter((id) => !gainOnly || !gainOnly.has(id))) : null);
    if (!ctx || !master || !inputs.length) return;
    const busNode = ensureBus();
    if (!busNode) return;
    const entries = sfxSchedule({ clips: inputs, rate: voiceRate, durationSec, positionSec });
    for (const entry of entries) {
      if (gainOnly && gainOnly.has(entry.id)) {
        const active = activeSources.find((item) => item.id === entry.id);
        if (active) {
          const now = ctx.currentTime;
          active.clipGain.gain.cancelScheduledValues(now);
          entry.points.forEach((point, index) => {
            if (index === 0) active.clipGain.gain.setValueAtTime(point.v, now + point.t);
            else active.clipGain.gain.linearRampToValueAtTime(point.v, now + point.t);
          });
        }
        continue;
      }
      if (onlyIds && !onlyIds.has(entry.id)) continue;
      const input = inputById.get(entry.id);
      if (!input) continue;
      const source = ctx.createBufferSource();
      source.buffer = input.buffer;
      source.loop = entry.loop;
      if (entry.loop) {
        source.loopStart = 0;
        source.loopEnd = input.lengthSamples / voiceRate;
      }
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      let node = gain;
      if (input.duckEnv) {
        // The clip's own duck envelope, starting at the clip's absolute place
        // (or the playhead when the clip is already sounding). One curve per
        // clip, so overlapping clips duck independently.
        const duck = ctx.createGain();
        const frameDur = input.duckEnv.frameSize / voiceRate;
        const startSec = entry.whenSec > 0 ? input.offsetSec : positionSec;
        const startFrame = Math.max(0, Math.floor(startSec / frameDur));
        const endFrame = Math.min(input.duckEnv.frames.length, Math.ceil((entry.endSec - startSec) / frameDur) + startFrame);
        const curve = input.duckEnv.frames.subarray(startFrame, endFrame);
        if (curve.length > 1) duck.gain.setValueCurveAtTime(curve, now + entry.whenSec, ((curve.length - 1) * frameDur));
        else duck.gain.setValueAtTime(curve[0] || 1, now + entry.whenSec);
        gain.connect(duck); duck.connect(busNode);
        node = duck;
      } else {
        gain.connect(busNode);
      }
      source.connect(gain);
      gain.gain.cancelScheduledValues(now);
      entry.points.forEach((point, index) => {
        if (index === 0) gain.gain.setValueAtTime(point.v, now + point.t);
        else gain.gain.linearRampToValueAtTime(point.v, now + point.t);
      });
      source.start(now + entry.whenSec, entry.bufferOffsetSec);
      activeSources.push({ id: entry.id, source, gain: node, clipGain: gain });
      source.onended = () => {
        stopSource(source);
        node.disconnect?.();
      };
    }
  }

  function startVoice(p) {
    stopSource(voiceSource);
    const source = ctx.createBufferSource();
    source.buffer = voiceBuffer;
    source.connect(voiceGain);
    const now = ctx.currentTime;
    startedAt = now;
    startPos = p;
    source.start(now, p);
    voiceSource = source;
    source.onended = () => {
      if (voiceSource !== source) return;
      stopSource(voiceSource);
      voiceSource = null;
      stopSources();
      status = 'idle';
      position = durationSec;
      if (typeof onEnd === 'function') onEnd();
    };
  }

  function maxDuration() {
    return plan && Number.isFinite(plan.durationSec) && plan.durationSec > durationSec ? plan.durationSec : durationSec;
  }

  function setClips(items, tracks) {
    if (!ctx) return 0;
    const safe = (Array.isArray(items) ? items : []).filter((item) => (
      (!item.rate || item.rate === voiceRate)
      && (item.channels || []).some((channel) => channel && channel.length > 0)
    ));
    const voiceLength = voiceBuffer ? voiceBuffer.length / voiceRate : 0;
    const naturalEnd = safe.reduce((max, item) => {
      const end = item.loop ? item.offsetSec : item.offsetSec + (Number.isFinite(item.fullSec) ? item.fullSec : (item.channels?.[0]?.length || 0) / voiceRate);
      return Math.max(max, end);
    }, voiceLength);
    const baseDuration = Math.max(durationSec, naturalEnd);
    const first = buildClipPlan({ items: safe, tracks, voiceLength, mixDurationSec: baseDuration });
    durationSec = Math.max(durationSec, first.durationSec);
    plan = buildClipPlan({ items: safe, tracks, voiceLength, mixDurationSec: durationSec });
    const originals = new Map((Array.isArray(items) ? items : []).map((item) => [item.id, item]));
    const next = plan.items.map((item) => {
      const original = originals.get(item.id);
      return original ? {
        ...original,
        startSec: item.startSec,
        effectiveGain: item.effectiveGain,
        gain: item.effectiveGain,
        track: item.track,
        fadeInSec: item.fadeInSec,
        fadeOutSec: item.fadeOutSec,
        loop: item.loop,
        duckEnv: original.duckEnv || null,
      } : null;
    }).filter(Boolean);
    const previous = new Map(inputs.map((item) => [item.id, item]));
    const nextIds = new Set(next.map((item) => item.id));
    const changed = new Set();
    for (const old of inputs) if (!nextIds.has(old.id)) changed.add(old.id);
    for (const item of next) {
      const old = previous.get(item.id);
      const same = old && old.startSec === item.startSec
        && old.effectiveGain === item.effectiveGain
        && old.fadeInSec === item.fadeInSec
        && old.fadeOutSec === item.fadeOutSec
        && old.loop === item.loop
        && old.track === item.track
        && old.duckEnv === item.duckEnv;
      if (!same) {
        changed.add(item.id);
      }
    }
    const gainOnly = new Set();
    for (const item of next) {
      const old = previous.get(item.id);
      const same = old && old.startSec === item.startSec
        && old.fadeInSec === item.fadeInSec
        && old.fadeOutSec === item.fadeOutSec
        && old.loop === item.loop
        && old.track === item.track
        && old.duckEnv === item.duckEnv;
      if (same && old.effectiveGain !== item.effectiveGain) gainOnly.add(item.id);
      if (!same) changed.add(item.id);
    }
    if (next.length === 0) durationSec = Math.max(durationSec, voiceLength);
    const signature = next.map((item) => [
      item.id, item.startSec, item.effectiveGain, item.fadeInSec, item.fadeOutSec,
      item.loop, item.track, envId(item.duckEnv), item.trimStartSec, item.trimEndSec,
      item.rate, originals.get(item.id)?.channels === item.channels ? 'same' : 'new',
    ].join(':')).join('\u0001');
    if (signature === lastSignature) return plan.items.length;
    lastSignature = signature;
    rebuildInputs(next);
    if (status === 'playing' && (changed.size || gainOnly.size)) scheduleClips(getPosition(), changed.size ? changed : null, gainOnly.size ? gainOnly : null);
    return plan.items.length;
  }

  function play() {
    if (!voiceBuffer || durationSec <= 0) return false;
    if (ctx.state === 'suspended') ctx.resume();

    let p = position;
    if (p >= maxDuration()) p = 0;
    startVoice(p);
    status = 'playing';
    scheduleClips(p);
    return true;
  }

  function pause() {
    if (status !== 'playing') return;
    position = getPosition();
    stopSource(voiceSource);
    voiceSource = null;
    stopSources();
    status = 'paused';
  }

  function seek(sec) {
    const at = Math.min(maxDuration(), Math.max(0, sec));
    if (status === 'playing') {
      startVoice(at);
      scheduleClips(at);
      return;
    }
    position = at;
  }

  function getPosition() {
    if (status !== 'playing') return position;
    const latency = Number.isFinite(ctx.outputLatency) && ctx.outputLatency >= 0
      ? ctx.outputLatency
      : 0;
    return Math.min(maxDuration(), Math.max(startPos, startPos + (ctx.currentTime - startedAt - latency)));
  }

  function getState() {
    return { status, position: getPosition(), durationSec, hasMusic: Boolean(plan && plan.items.length > 0) };
  }

  function setVolume(value) {
    if (!master) return;
    const v = Math.max(0, Math.min(1, value));
    master.gain.setValueAtTime(v, ctx.currentTime);
  }

  // The VOICE lane gain is separate from the master volume: the source feeds
  // voiceGain, so without this the lane mute/volume changed the UI only.
  function setVoiceGain(value) {
    if (!voiceGain) return;
    const v = Math.max(0, Math.min(1.5, Number.isFinite(value) ? value : 1));
    if (ctx) voiceGain.gain.setTargetAtTime(v, ctx.currentTime, 0.01);
    else voiceGain.gain.value = v;
  }

  function setOnEnd(fn) {
    onEnd = fn;
  }

  function close() {
    stopSource(voiceSource);
    voiceSource = null;
    stopSources();
    if (bus) bus.disconnect?.();
    bus = null;
    if (limiter) limiter.disconnect();
    limiter = null;
    if (ctx) ctx.close();
    ctx = null;
    voiceGain = null;
    master = null;
    durationSec = 0;
    status = 'idle';
    position = 0;
    plan = null;
    inputs = [];
    inputById = new Map();
    bufferCache = new Map();
    lastSignature = '';
    envIds.clear();
    startedAt = 0;
    startPos = 0;
    onEnd = null;
  }

  return { load, setClips, play, pause, seek, getPosition, getState, setVolume, setVoiceGain, setOnEnd, close };
}