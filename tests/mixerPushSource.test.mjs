import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipSource = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panelSource = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('clip row has a Push voice to Mixer lane button after the download button that calls the push handler', () => {
  const rowStart = clipSource.indexOf("className={'clip-row' +");
  assert.ok(rowStart > -1, 'clip-row must exist');
  const downloadAnchor = clipSource.indexOf("aria-label={'Download clip '", rowStart);
  assert.ok(downloadAnchor > rowStart, 'download button must be in the clip row');
  const pushAnchor = clipSource.indexOf('aria-label="Push voice to Mixer lane"', rowStart);
  assert.ok(pushAnchor > downloadAnchor, 'push button must come after the download button');
  const pushEnd = clipSource.indexOf('</button>', pushAnchor);
  const pushButton = clipSource.slice(pushAnchor, pushEnd);
  assert.ok(pushButton.includes('disabled={!hasClipAudio}'), 'push button must be disabled when the clip has no audio');
  assert.ok(pushButton.includes('onClick={(event) => { event.stopPropagation(); pushClip(segment); }}'), 'push button must call pushClip');
  assert.ok(clipSource.includes('const pushClip = (segment) =>'), 'pushClip handler must exist');
  assert.ok(clipSource.includes('sliceClip(audio.samples, segment.start, segment.end, fade)'), 'pushClip must slice the clip audio');
  assert.ok(clipSource.includes('onPushClip({'), 'pushClip must call the App handler');
});

test('App push handler upserts the clip entry and selects it', () => {
  const handlerStart = appSource.indexOf('const pushClipToMixer = (clip) =>');
  assert.ok(handlerStart > -1, 'pushClipToMixer must exist');
  const handlerEnd = appSource.indexOf('const openMixer = (force) =>', handlerStart);
  assert.ok(handlerEnd > handlerStart, 'pushClipToMixer must be followed by openMixer');
  const handler = appSource.slice(handlerStart, handlerEnd);
  assert.ok(handler.includes('setPushedVoices'), 'handler must update the pushed voice list');
  assert.ok(handler.includes('setPushedVoiceId'), 'handler must select the pushed voice');
  assert.ok(handler.includes('voice.clipId !== clip.clipId'), 'handler must not add a second entry for the same clip id');
  assert.ok(handler.includes("logEvent('Pushed ' + label + ' to the Mixer voice lane')"), 'handler must write the status line');
  assert.ok(handler.includes('mixerSessionRef.current = null'), 'pushing must drop the restored mixer session so the pushed clip wins');
  assert.ok(handler.includes('closeClipEditor()'), 'pushing must close the clip editor');
  assert.ok(handler.includes('openMixer(true)'), 'pushing must open the Mixer');
  assert.ok(appSource.includes('const [pushedVoices, setPushedVoices] = useState([])'), 'pushedVoices state must exist');
  assert.ok(appSource.includes('const [pushedVoiceId, setPushedVoiceId] = useState(null)'), 'pushedVoiceId state must exist');
});

test('MixerPanel starts on the pushed voice and App passes the merged options and loader', () => {
  assert.ok(panelSource.includes('preferredPart(scopeOptions)'), 'MixerPanel must select the pushed voice or the preferred part');
  assert.ok(panelSource.includes('scopeValue ?? localScope'), 'MixerPanel must be controlled by the App scope');
  assert.ok(panelSource.includes('const first = onScope ? scope : preferredPart(scopeOptions)'), 'MixerPanel open must load the selected or preferred voice');
  assert.ok(appSource.includes('const mixerVoiceOptions = ['), 'App builds the merged options');
  assert.ok(appSource.includes('...pushedVoices,'), 'App merges the pushed entries into the list');
  assert.ok(appSource.includes('return loadMixerVoice(scopeId);'), 'App must delegate reading scopes to loadMixerVoice');
  assert.ok(appSource.includes('<MixerPanel scopeOptions={mixerVoiceOptions} scopeValue={mixerScope} onScopeChange={setMixerScope} cutMarkers={mixerCutMarkers} loadVoice={loadMixerVoiceEntry} selectedVoice={pushedVoiceId}'), 'App must pass the merged options, the cut markers, the loader, the selection and the controlled scope');
});

test('App passes pushClipToMixer to ClipEditor', () => {
  assert.ok(appSource.includes('onPushClip={pushClipToMixer}'), 'App must pass the push handler to ClipEditor');
});