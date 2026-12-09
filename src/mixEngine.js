// Live mix engine over an AudioContext-like object. One shared plan (src/mixPlan.js) drives the graph.

import { scheduleAt } from './mixPlan.js';
import { MAX_SFX_CLIPS } from './mixSfx.js';
import { sfxSchedule } from './mixSfxPlan.js';

function stopSource(source) {
  if (!source) return;
  source.onended = null;
  source.stop();
}

function sameStructure(a, b) {
  return a.musicMode === b.musicMode
    && a.audibleStartSec === b.audibleStartSec
    && a.offsetIntoMusicSec === b.offsetIntoMusicSec
    && a.loop === b.loop
    && a.fadeIn.startSec === b.fadeIn.startSec
    && a.fadeIn.endSec === b.fadeIn.endSec
    && a.fadeOut.startSec === b.fadeOut.startSec
    && a.fadeOut.endSec === b.fadeOut.endSec
    && a.duck === b.duck;
}

export function createMixEngine({ createContext }) {
  let ctx = null;
  let voiceGain = null;
  let musicGain = null;
  let fadeNode = null;
  let duckNode = null;
  let master = null;
  let limiter = null;

  let voiceBuffer = null;
  let musicBuffer = null;
  let durationSec = 0;
  let musicSec = 0;

  let status = 'idle';
  let position = 0;
  let plan = null;

  let voiceSource = null;
  let musicSource = null;
  let voiceRate = 0, closed = false;
  let sfxBus = null, sfxBusMaster = null, sfxBusDucked = false;
  let sfxClips = [], sfxSources = [], sfxBufferCache = [];
  let startedAt = 0;
  let startPos = 0;
  let onEnd = null;

  function buildGraph() {
    voiceGain = ctx.createGain();
    musicGain = ctx.createGain();
    fadeNode = ctx.createGain();
    duckNode = ctx.createGain();
    master = ctx.createGain();
    master.gain.value = 1;
    voiceGain.connect(master);
    musicGain.connect(fadeNode);
    fadeNode.connect(duckNode);
    duckNode.connect(master);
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

  function load({ voice, music, rate: sampleRate, durationSec: planDurationSec } = {}) {
    stopSource(voiceSource);
    voiceSource = null;
    stopSource(musicSource);
    musicSource = null;
    stopSfxSources();

    if (!ctx) ctx = createContext();
    buildGraph();
    closed = false; voiceRate = Number.isFinite(sampleRate) ? sampleRate : 0;

    const voiceArray = voice || new Float32Array(0);
    const voiceLength = voiceArray.length;
    voiceBuffer = ctx.createBuffer(1, voiceLength, sampleRate);
    if (voiceLength > 0) voiceBuffer.copyToChannel(voiceArray, 0);

    musicBuffer = null;
    musicSec = 0;
    if (music && music.channels && music.channels.length > 0) {
      const channels = music.channels.slice(0, 2);
      const musicLength = channels[0].length;
      musicBuffer = ctx.createBuffer(channels.length, musicLength, sampleRate);
      for (let index = 0; index < channels.length; index += 1) {
        musicBuffer.copyToChannel(channels[index], index);
      }
      musicSec = musicLength / sampleRate;
    }

    const voiceBufferDuration = voiceLength / sampleRate;
    durationSec = Number.isFinite(planDurationSec) && planDurationSec > voiceBufferDuration ? planDurationSec : voiceBufferDuration;
    position = 0;
    status = 'idle';
    plan = null;
  }

  function setPlan(next) {
    const previous = plan;
    plan = next;
    if (!ctx || !voiceGain) return;

    const now = ctx.currentTime;
    voiceGain.gain.setValueAtTime(next.voiceGain, now);
    musicGain.gain.setValueAtTime(next.musicGain, now);

    if (status !== 'playing') return;
    if (previous && sameStructure(previous, next)) return;
    const rescheduleAt = getPosition();
    scheduleMusic(rescheduleAt);
    scheduleSfx(rescheduleAt);
  }

  // Lazy bus into master: bypasses fade, duck and music gain; created only once clips exist.
  function ensureSfxBus() {
    if (!ctx || !master) return null;
    if (sfxBus && sfxBusMaster === master) return sfxBus;
    if (sfxBus) sfxBus.disconnect?.();
    sfxBus = ctx.createGain();
    sfxBusDucked = false;
    sfxBus.gain.value = 1; sfxBus.connect(master); sfxBusMaster = master;
    return sfxBus;
  }
  function stopSfxSources() {
    for (const item of sfxSources) { stopSource(item.source); item.source.disconnect?.(); item.gain.disconnect?.(); }
    sfxSources = [];
  }

  function sfxBufferFor(stored) {
    const hit = sfxBufferCache.find((e) => e.id === stored.id && e.channels === stored.channels && e.rate === voiceRate);
    if (hit) return hit.buffer;
    const channels = stored.channels.slice(0, 2);
    const buffer = ctx.createBuffer(channels.length, channels[0].length, voiceRate);
    channels.forEach((channel, index) => buffer.copyToChannel(channel, index));
    sfxBufferCache.push({ id: stored.id, channels: stored.channels, rate: voiceRate, buffer });
    return buffer;
  }

  function scheduleSfx(positionSec) {
    stopSfxSources();
    if (!ctx || !master || !sfxClips.length) return;
    const bus = ensureSfxBus();
    const usable = sfxClips.filter((clip) => clip.rate === voiceRate);
    const duckClip = usable.find((clip) => clip.duckEnv);
    const busNow = ctx.currentTime;
    if (duckClip) {
      const { frames, frameSize } = duckClip.duckEnv;
      const k = Math.floor(positionSec / (frameSize / voiceRate));
      const curve = frames.subarray ? frames.subarray(k) : null;
      if (curve && curve.length >= 2) {
        bus.gain.cancelScheduledValues(busNow);
        bus.gain.setValueCurveAtTime(curve, busNow, ((curve.length - 1) * frameSize) / voiceRate);
        sfxBusDucked = true;
      }
    } else if (sfxBusDucked) {
      bus.gain.cancelScheduledValues(busNow);
      bus.gain.setValueAtTime(1, busNow);
      sfxBusDucked = false;
    }
    const sliced = usable.map((clip) => ({ id: clip.id, lengthSamples: clip.lengthSamples, offsetSec: clip.offsetSec, gain: clip.gain, fadeInSec: clip.fadeInSec, fadeOutSec: clip.fadeOutSec, loop: clip.loop }));
    const storedById = new Map(usable.map((clip) => [clip.id, clip]));
    const entries = sfxSchedule({ clips: sliced, rate: voiceRate, durationSec, positionSec });
    for (const entry of entries) {
      const stored = storedById.get(entry.id);
      if (!stored) continue;
      const source = ctx.createBufferSource();
      source.buffer = sfxBufferFor(stored);
      source.loop = entry.loop;
      if (entry.loop) { source.loopStart = 0; source.loopEnd = stored.lengthSamples / voiceRate; }
      const gain = ctx.createGain();
      source.connect(gain); gain.connect(bus);
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      entry.points.forEach((point, index) => { if (index === 0) gain.gain.setValueAtTime(point.v, now + point.t); else gain.gain.linearRampToValueAtTime(point.v, now + point.t); });
      source.start(now + entry.whenSec, entry.bufferOffsetSec); sfxSources.push({ source, gain });
    }
  }

  function setSfx(clips) {
    if (closed) return 0;
    const accepted = [];
    if (Array.isArray(clips)) {
      for (const clip of clips) {
        if (accepted.length >= MAX_SFX_CLIPS) break;
        if (!clip || typeof clip !== 'object' || clip.rate !== voiceRate) continue;
        const channels = clip.channels;
        if (!Array.isArray(channels) || !channels[0] || !(channels[0].length > 0)) continue;
        const duckEnv = clip.duckEnv && clip.duckEnv.frames && Number.isFinite(clip.duckEnv.frameSize) && clip.duckEnv.frameSize > 0 ? clip.duckEnv : null;
        accepted.push({
          id: String(clip.id ?? ''), channels, rate: clip.rate, offsetSec: clip.offsetSec, gain: clip.gain,
          fadeInSec: clip.fadeInSec, fadeOutSec: clip.fadeOutSec, loop: clip.loop, duckEnv, lengthSamples: channels[0].length });
      }
    }
    sfxClips = accepted;
    if (accepted.length) ensureSfxBus();
    if (status === 'playing') scheduleSfx(getPosition());
    return accepted.length;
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
      stopSource(musicSource);
      musicSource = null;
      stopSfxSources();
      voiceSource = null;
      status = 'idle';
      position = durationSec;
      if (typeof onEnd === 'function') onEnd();
    };
  }

  function scheduleMusic(p) {
    stopSource(musicSource);
    musicSource = null;
    if (!ctx) return;

    const now = ctx.currentTime;
    fadeNode.gain.cancelScheduledValues(now);
    duckNode.gain.cancelScheduledValues(now);
    if (!plan) return;

    const sched = scheduleAt(plan, p);
    const fade = sched.fade;
    fadeNode.gain.setValueAtTime(fade[0].v, now + fade[0].t);
    for (let i = 1; i < fade.length; i += 1) {
      fadeNode.gain.linearRampToValueAtTime(fade[i].v, now + fade[i].t);
    }

    if (sched.duck) {
      duckNode.gain.setValueCurveAtTime(sched.duck.curve, now, sched.duck.durationSec);
    } else {
      duckNode.gain.setValueAtTime(1, now);
    }

    if (sched.music && musicBuffer) {
      const source = ctx.createBufferSource();
      source.buffer = musicBuffer;
      source.loop = sched.music.loop;
      source.loopStart = 0;
      source.loopEnd = musicSec;
      source.connect(musicGain);
      source.start(now + sched.music.whenSec, sched.music.offsetSec);
      musicSource = source;
    }
  }

  function play() {
    if (!voiceBuffer || durationSec <= 0) return false;
    if (ctx.state === 'suspended') ctx.resume();

    let p = position;
    const maxDuration = plan && Number.isFinite(plan.durationSec) && plan.durationSec > durationSec ? plan.durationSec : durationSec;
    if (p >= maxDuration) p = 0;
    startVoice(p);
    status = 'playing';
    scheduleMusic(p);
    scheduleSfx(p);
    return true;
  }

  function pause() {
    if (status !== 'playing') return;
    position = getPosition();
    stopSource(voiceSource);
    voiceSource = null;
    stopSource(musicSource);
    musicSource = null;
    stopSfxSources();
    const now = ctx.currentTime;
    fadeNode.gain.cancelScheduledValues(now);
    duckNode.gain.cancelScheduledValues(now);
    status = 'paused';
  }

  function seek(sec) {
    const maxDuration = plan && Number.isFinite(plan.durationSec) && plan.durationSec > durationSec ? plan.durationSec : durationSec;
    const at = Math.min(maxDuration, Math.max(0, sec));
    if (status === 'playing') {
      startVoice(at);
      scheduleMusic(at);
      scheduleSfx(at);
      return;
    }
    position = at;
  }

  function getPosition() {
    if (status !== 'playing') return position;
    const latency = Number.isFinite(ctx.outputLatency) && ctx.outputLatency >= 0
      ? ctx.outputLatency
      : 0;
    const maxDuration = plan && Number.isFinite(plan.durationSec) && plan.durationSec > durationSec ? plan.durationSec : durationSec;
    return Math.min(maxDuration, Math.max(startPos, startPos + (ctx.currentTime - startedAt - latency)));
  }

  function getState() {
    return { status, position: getPosition(), durationSec, hasMusic: Boolean(musicBuffer) };
  }

  function setVolume(value) {
    if (!master) return;
    const v = Math.max(0, Math.min(1, value));
    master.gain.setValueAtTime(v, ctx.currentTime);
  }

  function setOnEnd(fn) {
    onEnd = fn;
  }

  function close() {
    stopSource(voiceSource);
    voiceSource = null;
    stopSource(musicSource);
    musicSource = null;
    stopSfxSources();
    if (sfxBus) sfxBus.disconnect?.();
    sfxBus = null; sfxBusMaster = null; sfxClips = []; sfxBufferCache = []; closed = true;
    if (limiter) limiter.disconnect();
    limiter = null;
    if (ctx) ctx.close();
    ctx = null;
    voiceGain = null;
    musicGain = null;
    fadeNode = null;
    duckNode = null;
    master = null;
    voiceBuffer = null;
    musicBuffer = null;
    durationSec = 0;
    musicSec = 0;
    status = 'idle';
    position = 0;
    plan = null;
    startedAt = 0;
    startPos = 0;
    onEnd = null;
  }

  return { load, setPlan, setSfx, play, pause, seek, getPosition, getState, setVolume, setOnEnd, close };
}