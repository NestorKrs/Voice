import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

const handler = (name) => {
  const start = source.indexOf('const ' + name + ' = (');
  assert.ok(start > -1, name + ' handler must exist');
  const end = source.indexOf('\n  };', start);
  assert.ok(end > start, name + ' handler must have a body');
  return source.slice(start, end);
};

test('Clip editor has an SRT button next to Download with its exact disabled reasons', () => {
  const downloadAnchor = source.indexOf('>Download</button>');
  assert.ok(downloadAnchor > -1, 'the download button must exist');
  const srtAnchor = source.indexOf('>SRT</button>', downloadAnchor);
  assert.ok(srtAnchor > downloadAnchor, 'SRT must sit next to Download');
  const buttonEnd = source.indexOf('</button>', srtAnchor);
  const button = source.slice(srtAnchor - 400, buttonEnd + 8);
  assert.ok(button.includes('disabled={Boolean(srtDisabledReason)}'), 'SRT must be disabled by its reason');
  assert.ok(button.includes("title={srtDisabledReason || undefined}"), 'SRT has no enabled title and uses the reason when disabled');
  assert.ok(button.includes('onClick={() => exportSrt(selectedClips)}'), 'SRT must export the selected clips');
  assert.ok(source.includes("const srtDisabledReason = !audio ? 'No audio loaded.'"), 'no-audio reason must be exact');
  assert.ok(source.includes("? 'Cut the audio first.' : ''"), 'no-cuts reason must be exact');
});

test('SRT handler saves before any await and reports the exact empty-text message', () => {
  const body = handler('exportSrt');
  const saveAt = body.indexOf('clipExportDeps.save(');
  assert.ok(saveAt > -1, 'SRT must use the save helper');
  const firstAwait = body.indexOf('await');
  assert.ok(firstAwait === -1 || saveAt < firstAwait, 'the save call must come before the first await');
  assert.ok(body.includes("setExportMsg('No clip has text to write.')"), 'exact all-skipped message');
  assert.ok(body.includes("setExportMsg('Cut the audio first.')"), 'exact no-cuts message');
  assert.ok(body.includes("setExportMsg('No audio loaded.')"), 'exact no-audio message');
});

test('the ZIP gets the same SRT next to the cut list', () => {
  const start = source.indexOf('const exportZip = (only) =>');
  assert.ok(start > -1, 'exportZip must exist');
  const end = source.indexOf('\n  };', start);
  assert.ok(end > start, 'exportZip must have a body');
  const zip = source.slice(start, end);
  assert.ok(zip.includes("srtBase(only) + '.srt'"), 'the ZIP entry must be an .srt');
  assert.ok(zip.includes('entries.push'), 'the SRT must be added to the ZIP entries');
  assert.ok(zip.includes('buildZipEntries'), 'the ZIP must still build the clips and cut list');
});

test('Cut at sentences uses the alignment, one undo step and never estimated times or speech', () => {
  const body = handler('applySentenceCuts');
  assert.ok(body.includes('cutsAtSentences('), 'must call cutsAtSentences');
  assert.ok(body.includes('alignTimeMap('), 'must align the chunk text');
  assert.ok(body.includes('sentenceRanges('), 'must take sentence ends from the text');
  assert.equal((body.match(/applyCuts\(/g) || []).length, 1, 'the whole batch must be one undo step');
  assert.ok(body.includes('minGapMs: 200'), 'existing cuts within 200 ms must be dropped');
  assert.ok(body.includes("'Cut ' + added.length + ' of ' + totalSentences + ' sentences'"), 'must report Cut n of M sentences');
  assert.ok(body.includes('totalSentences += sentenceEnds.length;'), 'M counts every sentence in the part');
  assert.ok(body.includes('silences: silenceResult.silences'), 'must pass the part pauses to the cut step');
  assert.ok(body.includes('offset: start'), 'must apply the part start offset');
  assert.ok(body.includes('chunk(s) skipped'), 'must report the number of chunks skipped');
  for (const forbidden of ['requestSpeech', 'fetch(', 'counter', 'estimated', 'estimatedText']) {
    assert.ok(!body.includes(forbidden), 'sentence handler must not use ' + forbidden);
  }
});

test('the sentence button is disabled with an exact reason and calls the handler', () => {
  const anchor = source.indexOf('aria-label="Cut at sentences"');
  assert.ok(anchor > -1, 'the sentence button must exist');
  const end = source.indexOf('</button>', anchor);
  const button = source.slice(Math.max(0, anchor - 500), end + 8);
  assert.ok(button.includes('disabled={!audio}'), 'must be disabled without audio');
  assert.ok(button.includes("title={!audio ? 'No audio'"), 'disabled reason must be exact');
  assert.ok(button.includes('onClick={applySentenceCuts}'), 'must call the sentence handler');
});