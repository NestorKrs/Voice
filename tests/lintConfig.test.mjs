import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../.oxlintrc.json', import.meta.url), 'utf8'));
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

const overrideFor = (file) => config.overrides.find((entry) => entry.files && entry.files.includes(file));

test('lint config scopes the intentional-pattern rules to the named files only', () => {
  assert.equal(overrideFor('src/MixerPanel.jsx').rules['react/refs'], 'off');
  assert.equal(overrideFor('src/MixerPanel.jsx').rules['react-hooks/exhaustive-deps'], 'off');
  assert.equal(overrideFor('src/ClipEditor.jsx').rules['react/set-state-in-effect'], 'off');
  assert.equal(overrideFor('src/App.jsx').rules['react/purity'], 'off');
  assert.equal(overrideFor('src/App.jsx').rules['react-hooks/exhaustive-deps'], undefined, 'App keeps exhaustive-deps on');
  assert.equal(overrideFor('src/TextReadView.jsx').rules['react-hooks/exhaustive-deps'], undefined, 'TextReadView keeps exhaustive-deps on');
});

test('the unused imports and parameter from the lint run are gone', () => {
  assert.equal(app.includes('memo, useSyncExternalStore'), false, 'App no longer imports memo/useSyncExternalStore');
  assert.equal(app.includes("from './chunkRow.jsx'"), false, 'App no longer imports the chunk rows (ChunkList does)');
  assert.equal(panel.includes("from './mixSnap.js'"), false, 'MixerPanel no longer imports mixSnap');
  assert.ok(draw.includes('export function drawMusicLane(ctx, { deviceWidth, deviceHeight, info, trim, offsetSec, viewSpanSec, accent, line, panel })'), 'drawMusicLane no longer destructures the unused viewStartSec');
});
