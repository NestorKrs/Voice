import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/ModelsPanel.jsx', import.meta.url), 'utf8');
const model = readFileSync(new URL('../src/modelsModel.js', import.meta.url), 'utf8');

test('ModelsPanel is imported and rendered in the reader section', () => {
  assert.ok(app.includes("import ModelsPanel from './ModelsPanel.jsx';"), 'App imports ModelsPanel');
  assert.ok(app.includes('<ModelsPanel'), 'App renders ModelsPanel');
});

test('the right panel head shows Reader / Tag library / Models', () => {
  assert.ok(app.includes("modelsOpen ? 'Models' : libraryOpen ? 'Tag library' : 'Reader'"), 'the head title chooses Models, Tag library or Reader');
  assert.ok(app.includes('<span className="panel-title\">{modelsOpen'), 'the title is computed from the open flags');
});

test('with nothing open the head stays Reader plus the voice name', () => {
  const titlesStart = app.indexOf('className="reader-head-titles"');
  const titlesEnd = app.indexOf('studio-head-actions', titlesStart);
  const readerTitles = app.slice(titlesStart, titlesEnd);
  assert.ok(readerTitles.includes("modelsOpen ? 'Models' : libraryOpen ? 'Tag library' : 'Reader'"), 'the title chooses Reader with nothing open');
  assert.ok(readerTitles.includes('!modelsOpen && !libraryOpen && <span className="now"'), 'the voice name is shown with nothing open');
  assert.ok(readerTitles.includes('voiceLabel(provider, settings.voice)'), 'the voice name renders voiceLabel');
});

test('the voice name is gone from the head while Tag library or Models is open', () => {
  assert.ok(app.includes('!modelsOpen && !libraryOpen && <span className="now"'), 'the voice-name span is gated on neither panel being open');
  assert.equal(app.includes('editor-subtitle'), false, 'the Tag Library subtitle is gone');
});

test('the Script panel head has the teal Choose model and voice button', () => {
  assert.ok(app.includes('aria-label="Choose model and voice"'), 'the button has the accessible name');
  assert.ok(app.includes("title={mixerOpen ? 'Close Mixer first' : undefined}"), 'enabled button has no title; disabled shows the block reason');
  assert.ok(app.includes('className="voice-btn"'), 'the button uses the voice-btn class');
  assert.ok(app.includes('onClick={openModels}'), 'the button opens the Models panel');
  assert.ok(app.includes('modelShortLabel(provider)'), 'the button label uses the short provider label');
});

test('the voice button label is short model plus voice, e.g. "HeyGen · vincent ▾"', () => {
  const line = app.split('\n').find((l) => l.includes('className="voice-btn"'));
  assert.ok(line, 'the voice button exists');
  assert.ok(line.includes('modelShortLabel(provider)'), 'the label starts with the short provider label');
  assert.ok(line.includes("' · ' + voiceLabel(provider, settings.voice)"), 'the chosen voice follows the model');
  assert.ok(line.includes("+ ' ▾'"), 'the label ends with the dropdown indicator');
});

test('the voice button is teal through the existing accent variable', () => {
  assert.ok(css.includes('.voice-btn { flex: none; color: var(--accent);'), 'the voice button uses var(--accent)');
});

test('the top bar model dropdown and voice name are removed', () => {
  assert.equal(app.includes('provider-select'), false, 'the provider select markup is gone');
  assert.equal(app.includes('topbar-voice'), false, 'the top bar voice name is gone');
  assert.equal(css.includes('.provider-select'), false, 'the provider-select CSS rule is gone');
  assert.equal(css.includes('.drawer .voice-row'), false, 'the settings voice-row CSS is gone');
});

test('the Settings provider and voice card is removed', () => {
  assert.equal(app.includes('voice-row'), false, 'the settings voice row markup is gone');
  assert.equal(app.includes('handleVoiceSelect'), false, 'the voice select handler is gone');
});

test('picking a model or voice never makes a speech request', () => {
  assert.equal(panel.includes('requestSpeech'), false, 'ModelsPanel has no requestSpeech');
  assert.equal(panel.includes('speak('), false, 'ModelsPanel has no speak(');
  assert.equal(model.includes('requestSpeech'), false, 'modelsModel has no requestSpeech');
  assert.equal(model.includes('speak('), false, 'modelsModel has no speak(');
});

test('the provider/voice handler saves the chosen voice', () => {
  assert.ok(app.includes('const handleProviderChange = (id, voice) => {'), 'handleProviderChange accepts a voice');
  assert.ok(app.includes('provider: next.id, voice'), 'the save includes the chosen voice');
  assert.equal(app.includes('voice: undefined'), false, 'the voice is no longer forced to undefined');
});

test('Save settings no longer commits the voice', () => {
  const start = app.indexOf('const handleSaveSettings = () => {');
  const end = app.indexOf('\n  };', start) + 4;
  const body = app.slice(start, end);
  assert.equal(body.includes('voice:'), false, 'handleSaveSettings does not commit voice');
});

test('the disabled reason is exact and shown in the panel and on each row', () => {
  assert.ok(panel.includes('modelDisabledReason(isBusy)'), 'the panel wires the disabled reason');
  assert.ok(panel.includes("title={disabled ? reason : (row.inUse ? 'In use' : row.label)}"), 'each row carries the reason as its title when disabled');
  assert.ok(model.includes("return isBusy ? 'Stop playback to change the voice.' : '';"), 'the model returns the exact reason');
});

test('the Models panel opens on the provider in use', () => {
  const start = panel.indexOf('if (seenProvider !== providerId) {');
  assert.ok(start > -1, 'the provider guard exists');
  const guard = panel.slice(start, panel.indexOf('\n  }', start));
  assert.ok(guard.includes('setSeenProvider(providerId);'), 'the guard records the new provider');
  assert.ok(guard.includes('setTab(providerId);'), 'the guard moves the tab to the provider in use');
  assert.ok(app.includes('<ModelsPanel providers={providers} providerId={provider.id}'), 'App passes the current provider id');
});

test('switching provider tabs clears any custom ID, so a voice is never saved under another provider', () => {
  const start = panel.indexOf('if (seenTab !== tab) {');
  assert.ok(start > -1, 'the tab guard exists');
  const guard = panel.slice(start, panel.indexOf('\n  }', start));
  assert.ok(guard.includes('setSeenTab(tab);'), 'the guard records the new tab');
  assert.ok(guard.includes('setVoiceCustom(false);'), 'the guard clears the custom ID flag');
  assert.ok(guard.includes("setVoiceInput('');"), 'the guard clears the typed custom ID');
  assert.ok(panel.includes('const provider = providers.find((p) => p.id === tab) || providers[0];'), 'the tab provider drives the row list');
});

test('the Custom ID box confirms through a Confirm button and never saves empty', () => {
 assert.ok(panel.includes('confirmCustom'), 'the Confirm button has a handler');
 assert.ok(panel.includes("if (id === '') return;"), 'the confirm handler ignores an empty ID');
 assert.ok(panel.includes("if (rowVoice === '__custom__') { setVoiceCustom(true); return; }"), 'Custom ID... only opens the text box');
 assert.equal(panel.includes('onPick(tab.id'), false, 'the pick sends the tab provider, never tab.id');
 assert.ok(panel.includes('onPick(tab, rowVoice)'), 'the pick sends the open tab\'s provider');
});

test('Random and Custom ID appear only where the old Settings offered them (named-voice providers)', () => {
  assert.ok(panel.includes("if (named.length > 0) rows.push({ id: 'random'"), 'Random is gated on named voices');
  assert.ok(panel.includes("if (named.length > 0) rows.push({ id: '__custom__'"), 'Custom ID is gated on named voices');
  assert.equal(panel.includes('voice: \'__custom__\''), true, 'the Custom ID row voice is the sentinel, never sent');
  assert.ok(model.includes('export function modelShortLabel'), 'modelShortLabel exists for the tab/button labels');
});

test('the provider tabs are always clickable', () => {
  assert.equal(panel.includes('disabled={disabled}'), false, 'no tab button is disabled');
  assert.equal(panel.includes('if (!disabled) setTab'), false, 'no tab click guard');
});

test('picking a row sends the open tab provider id', () => {
  assert.ok(panel.includes('onPick(tab, rowVoice)'), 'pick is called with the tab provider id');
});

test('the In use mark compares the open tab provider', () => {
  assert.ok(panel.includes("modelInUse(tab, v.id, providerId, voice)"), 'named rows use tab');
  assert.ok(panel.includes("modelInUse(tab, '', providerId, voice)"), 'the Random row uses tab');
});

test('picking resets the player and never touches the audio cache', () => {
  const start = app.indexOf('const handleProviderChange = (id, voice) => {');
  const end = app.indexOf('\n  };', start) + 4;
  const body = app.slice(start, end);
  assert.ok(body.includes('cancelScheduler();'), 'picking cancels the scheduler');
  assert.ok(body.includes('resetSchedToIdle();'), 'picking resets the scheduler to idle');
  assert.ok(body.includes('playerEngineRef.current.stop()'), 'picking stops the audio');
  assert.ok(body.includes("setJobError('')"), 'picking clears the error');
  assert.equal(body.includes('cache.clear'), false, 'the audio cache is not cleared');
});
