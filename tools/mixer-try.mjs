// Real-voice try tool: mix a real voice WAV and a music WAV with the real mixDown.
// Dev tool: no dependency, no network.
// Run: node tools/mixer-try.mjs --voice tools/mixer-try-in/voice.wav \
//        --music tools/mixer-try-in/music.wav --out tools/mixer-try-out/mix.wav
import { mixDown } from '../src/mixCore.js';
import { DEFAULT_PARAMS, MAX_MIX_VOICE_SECONDS } from '../src/mixPlan.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// Every flag maps to an option mixDown or DEFAULT_PARAMS reads, in real units.
const FLAGS = {
  '--voice': 'path',
  '--music': 'path',
  '--out': 'path',
  '--duck': 'onoff',
  '--offset': 'number',
  '--fadein': 'number',
  '--fadeout': 'number',
  '--loop': 'onoff',
  '--musicgain': 'number',
  '--voicegain': 'number',
  '--selftest': 'bool',
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    let token = argv[i];
    let value;
    const eq = token.indexOf('=');
    if (eq !== -1) {
      value = token.slice(eq + 1);
      token = token.slice(0, eq);
    }
    const kind = FLAGS[token];
    if (!kind) {
      console.error(`flag ${token} is not supported by mixDown`);
      process.exit(2);
    }
    if (kind === 'bool') {
      args[token] = value === undefined ? true : value !== 'false';
      continue;
    }
    if (value === undefined) value = argv[i + 1];
    args[token] = value;
    if (kind !== 'bool') i += 1;
  }
  return args;
}

// Minimal RIFF/WAVE reader: PCM 16-bit (format 1) or 32-bit float (format 3),
// 1 or 2 channels. Returns { sampleRate, channels } with one Float32Array per channel.
function readWav(path) {
  let buf;
  try {
    buf = readFileSync(path);
  } catch (e) {
    throw new Error(`Not a WAV file: ${path}`);
  }
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`Not a WAV file: ${path}`);
  }
  let offset = 12;
  let audioFormat = null;
  let numChannels = null;
  let sampleRate = null;
  let bitsPerSample = null;
  let dataStart = -1;
  let dataLen = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') {
      audioFormat = buf.readUInt16LE(body);
      numChannels = buf.readUInt16LE(body + 2);
      sampleRate = buf.readUInt32LE(body + 4);
      bitsPerSample = buf.readUInt16LE(body + 14);
    } else if (id === 'data') {
      dataStart = body;
      dataLen = Math.min(size, buf.length - body);
    }
    offset = body + size + (size % 2);
  }
  const isPcm16 = audioFormat === 1 && bitsPerSample === 16;
  const isFloat32 = audioFormat === 3 && bitsPerSample === 32;
  if ((!isPcm16 && !isFloat32) || (numChannels !== 1 && numChannels !== 2)) {
    throw new Error(`Unsupported WAV format (need 16-bit PCM or 32-bit float): ${path}`);
  }
  const bytesPerSample = bitsPerSample / 8;
  const frameCount = dataStart >= 0 ? Math.floor(dataLen / (bytesPerSample * numChannels)) : 0;
  const channels = [];
  for (let c = 0; c < numChannels; c += 1) channels.push(new Float32Array(frameCount));
  for (let f = 0; f < frameCount; f += 1) {
    for (let c = 0; c < numChannels; c += 1) {
      const p = dataStart + (f * numChannels + c) * bytesPerSample;
      channels[c][f] = isPcm16 ? buf.readInt16LE(p) / 32768 : buf.readFloatLE(p);
    }
  }
  return { sampleRate, channels };
}

function toMono(channels) {
  if (channels.length === 1) return channels[0];
  const n = channels[0].length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) out[i] = (channels[0][i] + channels[1][i]) / 2;
  return out;
}

// 16-bit stereo WAV, header written by hand.
function writeWav(path, left, right, rate) {
  const n = left.length;
  const dataLen = n * 4;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataLen, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataLen, 40);
  let o = 44;
  for (let i = 0; i < n; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), o);
    o += 2;
    buf.writeInt16LE(Math.round(r * 32767), o);
    o += 2;
  }
  writeFileSync(path, buf);
  return buf.length;
}

function selftest() {
  const rate = 16000;
  const n = 200;
  const left = new Float32Array(n).fill(0.25);
  const right = new Float32Array(n).fill(-0.5);
  const outPath = 'tools/mixer-try-out/selftest.wav';
  mkdirSync('tools/mixer-try-out', { recursive: true });
  writeWav(outPath, left, right, rate);
  const back = readWav(outPath);
  const first = back.channels[0][0];
  const checks = [
    ['rate', back.sampleRate === rate],
    ['channels', back.channels.length === 2],
    ['length', back.channels[0].length === n],
    ['firstSample', Math.abs(first - left[0]) <= 1 / 32767],
  ];
  let ok = true;
  for (const [name, pass] of checks) {
    console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`);
    if (!pass) ok = false;
  }
  console.log(`firstSample read=${first} want=${left[0]}`);
  console.log(ok ? 'SELFTEST PASS' : 'SELFTEST FAIL');
  process.exit(ok ? 0 : 1);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args['--selftest']) selftest();

  for (const required of ['--voice', '--music', '--out']) {
    if (args[required] === undefined) {
      console.error(`usage: node tools/mixer-try.mjs --voice <wav> --music <wav> --out <wav>`);
      process.exit(2);
    }
  }

  const voice = readWav(args['--voice']);
  const music = readWav(args['--music']);
  const rate = voice.sampleRate;
  if (voice.sampleRate !== music.sampleRate) {
    throw new Error(`Voice and music sample rates differ (${voice.sampleRate} Hz and ${music.sampleRate} Hz). Convert the music, for example: ffmpeg -i music.mp3 -ar ${voice.sampleRate} -ac 2 music.wav`);
  }

  const voiceMono = toMono(voice.channels);
  const voiceSeconds = voiceMono.length / rate;
  if (voiceSeconds > MAX_MIX_VOICE_SECONDS) {
    throw new Error(`Voice is too long for the Mixer (${Math.floor(voiceSeconds)} s, maximum ${MAX_MIX_VOICE_SECONDS} s).`);
  }
  const musicSeconds = music.channels[0].length / rate;

  const options = {
    voiceGain: args['--voicegain'] !== undefined ? Number(args['--voicegain']) : DEFAULT_PARAMS.voiceGain,
    musicGain: args['--musicgain'] !== undefined ? Number(args['--musicgain']) : DEFAULT_PARAMS.musicGain,
    duck: args['--duck'] === undefined ? true : args['--duck'] !== 'off',
    loop: args['--loop'] === undefined ? false : args['--loop'] !== 'off',
    musicStartSamples: Math.round((args['--offset'] !== undefined ? Number(args['--offset']) : DEFAULT_PARAMS.musicStartSec) * rate),
    fadeInSamples: Math.round((args['--fadein'] !== undefined ? Number(args['--fadein']) : DEFAULT_PARAMS.fadeInSec) * rate),
    fadeOutSamples: Math.round((args['--fadeout'] !== undefined ? Number(args['--fadeout']) : DEFAULT_PARAMS.fadeOutSec) * rate),
  };

  const result = mixDown({ voice: voiceMono, music: { channels: music.channels }, rate, options });
  const size = writeWav(args['--out'], result.channels[0], result.channels[1], rate);

  console.log(`voice: ${voiceSeconds} s`);
  console.log(`music: ${musicSeconds} s`);
  console.log(`rate: ${rate} Hz`);
  console.log(`options: ${JSON.stringify(options)}`);
  console.log(`out: ${args['--out']}`);
  console.log(`bytes: ${size}`);
  console.log(`peak: ${result.peak}`);
}

try {
  main();
} catch (e) {
  console.error(e.message);
  process.exit(1);
}