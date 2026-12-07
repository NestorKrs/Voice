import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

function wrapperFor(ariaLabel) {
  const at = panel.indexOf('aria-label="' + ariaLabel + '"');
  assert.ok(at > -1, 'expected an input with aria-label="' + ariaLabel + '"');
  const open = panel.lastIndexOf('<div className="', at);
  assert.ok(open > -1, 'expected a wrapper div before ' + ariaLabel);
  return panel.slice(open + '<div className="'.length, panel.indexOf('"', open + '<div className="'.length));
}

test('the track, preview volume and seek sliders share one wrapper class', () => {
  const track = wrapperFor('Voice volume');
  const preview = wrapperFor('Preview volume');
  const seek = wrapperFor('Seek');
  for (const name of [track, preview, seek]) {
    assert.ok(name.split(' ').includes('pill-slider'), 'missing pill-slider on: ' + name);
    assert.ok(name.split(' ').includes('mixer-volume'), 'missing mixer-volume on: ' + name);
  }
  assert.equal(track, 'pill-slider mixer-volume', 'the track wrapper is the reference');
});

test('no mixer slider wrapper carries the bare slider class that positions it absolutely', () => {
  for (const label of ['Voice volume', 'Preview volume', 'Seek']) {
    const name = wrapperFor(label);
    assert.equal(name.split(' ').includes('slider'), false, label + ' must not carry the bare slider class: ' + name);
  }
});

test('both labels are hidden labels (aria-label only, no visible text node)', () => {
  for (const label of ['Preview volume', 'Seek']) {
    const at = panel.indexOf('aria-label="' + label + '"');
    const open = panel.lastIndexOf('<div className="', at);
    const close = panel.indexOf('</div>', at);
    const block = panel.slice(open, close);
    assert.ok(block.includes('type="range"'), label + ' must be a range input');
    assert.equal(/sr-only|visually-hidden|slider-label/.test(block), false, label + ' needs no hidden-label class because it renders no label text');
    assert.equal(block.includes('>' + label + '<'), false, label + ' must not render a visible label');
  }
});

test('the seek slider keeps its handler, its disabled title and the default preview volume', () => {
  const seekAt = panel.indexOf('aria-label="Seek"');
  const seekBlock = panel.slice(panel.lastIndexOf('<div className="', seekAt), panel.indexOf('</div>', seekAt));
  assert.ok(seekBlock.includes('engineRef.current.seek(Number(e.target.value))'), 'the seek handler must stay');
  assert.ok(seekBlock.includes("title={!voiceInfo || voiceInfo.total === 0 ? 'Load a voice first.' : ''}"), 'the seek title must stay');
  const previewAt = panel.indexOf('aria-label="Preview volume"');
  const previewBlock = panel.slice(panel.lastIndexOf('<div className="', previewAt), panel.indexOf('</div>', previewAt));
  assert.ok(previewBlock.includes('setPreviewVolume(Number(e.target.value))'), 'the preview handler must stay');
  assert.ok(previewBlock.includes('engineRef.current.setVolume(Number(e.target.value))'), 'the preview must reach the engine');
  assert.ok(panel.includes('const [previewVolume, setPreviewVolume] = useState(1)'), 'the default preview volume must stay');
});

test('the seek wrapper widens with flex only, never a viewport size', () => {
  const rule = css.slice(css.indexOf('.mixer-seek-wide {'), css.indexOf('}', css.indexOf('.mixer-seek-wide {')));
  assert.ok(rule.includes('flex: 1 1 auto;'), 'the wide class must set flex');
  assert.ok(rule.includes('min-width: 200px;'), 'the wide class must set min-width');
  assert.equal(/\d+vw|\d+vh/.test(rule), false, 'the wide class must not size in viewport units: ' + rule.trim());
});

test('no range input rule gives an input a viewport-sized width or height', () => {
  const rangeRules = css.match(/[^{}]*input\[type="range"\][^{}]*\{[^}]*\}/g) || [];
  assert.ok(rangeRules.length > 0, 'expected the shared range rules');
  for (const rule of rangeRules) {
    assert.equal(/width:\s*\d+(vw|vh)/.test(rule), false, 'viewport width on a range input: ' + rule.trim());
    assert.equal(/height:\s*\d+(vw|vh)/.test(rule), false, 'viewport height on a range input: ' + rule.trim());
  }
});