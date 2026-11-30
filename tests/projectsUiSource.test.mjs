import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

function between(startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing ' + startMarker);
  const end = src.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing ' + endMarker);
  return src.slice(start, end);
}

const countBody = between('  useEffect(() => {\n    cachedCountTokenRef.current += 1;', '  const canStart =');
const resetBody = between('  const resetForNewText = () => {', '  const cancelProjectConfirm = () => {');
const confirmBody = between('  const cancelProjectConfirm = () => {', '  const recallReason = (record) => {');
const promptBody = between('  const recallPrompt = (record) => {', '  const recallProject = async (record) => {');
const recallBody = between('  const recallProject = async (record) => {', '  const forgetProject = async (record) => {');
const card = between('          <section className="settings-card">\n            <div className="settings-row">\n              <div className="row-text"><span className="row-label">Projects</span></div>', '          <div className="footnote projects-note">');
const rootLine = src.slice(src.indexOf('    <div className={`app '), src.indexOf('      <header className="topbar">'));

test('the projects card reuses the settings-card markup with one text-button family', () => {
  assert.ok(card.includes('<section className="settings-card">'));
  assert.ok(card.includes('className="settings-row project-row"'));
  assert.ok(card.includes('className="row-text"'));
  assert.ok(card.includes('className="project-list"'));
  assert.equal((card.match(/segmented-text-button project-btn/g) || []).length >= 6, true);
  assert.equal(card.includes('btn-danger'), false);
  assert.equal(card.includes('<svg'), false);
  assert.equal(/section-title|row-divider|bordered-picker/.test(card), false);
});

test('each row shows the title, date, characters, provider label and voice', () => {
  assert.ok(card.includes('{record.title}'));
  assert.ok(card.includes('formatDate(record.savedAt)'));
  assert.ok(card.includes('{record.chars} characters'));
  assert.ok(card.includes('providerLabel(source)'));
  assert.ok(card.includes("record.voice || 'default voice'"));
});

test('the cached count is lazy, sequential, cancellable and keyed by project', () => {
  assert.ok(countBody.includes('getProvider(providers, record.provider)'));
  assert.ok(countBody.includes('chunkText(record.text, record.chunkSize)'));
  assert.ok(countBody.includes('services.makeKey({ text: chunk, voice: record.voice, provider: p })'));
  assert.equal((countBody.match(/services\.cache\.has\(/g) || []).length, 2);
  assert.ok(countBody.includes('hasPauses(chunk)'));
  assert.ok(countBody.includes('extractPauses(chunk).clean'));
  assert.ok(countBody.includes('for (const record of projectList)'));
  assert.ok(countBody.includes('for (const chunk of list)'));
  assert.ok(countBody.includes('}, [drawerOpen, projectList, cacheSize]);'));
  assert.ok((countBody.match(/cachedCountTokenRef\.current !== token/g) || []).length >= 3);
  assert.ok((countBody.match(/cachedCountTokenRef\.current === token/g) || []).length >= 2);
  assert.ok(countBody.includes('return () => { cachedCountTokenRef.current += 1; };'));
  assert.ok(!countBody.includes('Promise.all'));
});

test('cache results are kept per id, checked while open and cleared when the cache size changes', () => {
  assert.ok(countBody.includes('if (!drawerOpen || !services) return undefined;'));
  assert.ok(countBody.includes('cacheSizeSeenRef.current !== cacheSize'));
  assert.ok(countBody.includes('setProjectCacheCounts({})'));
  assert.ok(countBody.includes('[record.id]: { hit, total: list.length }'));
  assert.ok(card.includes("'audio cached ' + cached.hit + '/' + cached.total"));
  assert.ok(card.includes("'checking...'"));
});

test('a cache check failure shows its exact reason, never a guess', () => {
  assert.ok(countBody.includes('[record.id]: { error: m }'));
  assert.ok(countBody.includes("e && e.message ? e.message : 'error'"));
  assert.ok(card.includes('cached.error ? cached.error'));
});

test('a missing provider disables Recall with the exact reason in the row', () => {
  assert.ok(src.includes("if (getProvider(providers, record.provider).id !== record.provider) return 'provider not available';"));
  assert.ok(card.includes("unavailable ? 'provider not available'"));
  assert.ok(card.includes('disabled={!!reason}'));
  assert.ok(card.includes('title={reason ||'));
  assert.ok(card.includes('{reason ? <span className="helper project-reason">'));
});

test('the recall prompts use the cached count only when it is known', () => {
  assert.ok(promptBody.includes('cached.total - cached.hit'));
  assert.ok(promptBody.includes("'Replace the current text? All audio is cached.'"));
  assert.ok(promptBody.includes("'Replace the current text? ' + needed + ' requests needed.'"));
  assert.ok(promptBody.includes("'Replace the current text? Cached audio unknown.'"));
  assert.ok(promptBody.includes('if (!cached || cached.error)'));
});

test('Recall saves the current text before loading the record and resetting the session', () => {
  assert.equal((recallBody.match(/saveCurrentProject\(\);/g) || []).length, 1);
  assert.equal(/await\s+saveCurrentProject\s*\(/.test(recallBody), false);
  const save = recallBody.indexOf('saveCurrentProject();');
  const text = recallBody.indexOf('setText(record.text);');
  const reset = recallBody.indexOf('resetForNewText();');
  const touch = recallBody.indexOf('touchRecord(');
  const refresh = recallBody.indexOf('refreshProjectList();');
  const close = recallBody.indexOf('setDrawerOpen(false);');
  assert.ok(save !== -1 && text !== -1 && reset !== -1 && touch !== -1 && refresh !== -1 && close !== -1);
  assert.ok(save < text && text < reset && reset < touch && touch < refresh && refresh < close);
});

test('Recall applies only provider, voice and chunkSize and leaves lookahead and the daily limit alone', () => {
  assert.ok(recallBody.includes('provider: record.provider'));
  assert.ok(recallBody.includes("voice: record.voice === '' ? undefined : record.voice"));
  assert.ok(recallBody.includes('chunkSize: record.chunkSize > 0 ? record.chunkSize : settings.chunkSize'));
  assert.ok(recallBody.includes('saveSettings(storage, next)'));
  assert.ok(recallBody.includes("setNotice('Could not save the settings in this browser.');"));
  assert.ok(recallBody.includes('loadSettings(storage)'));
  assert.ok(recallBody.includes('setVoiceInput(loaded.voice)'));
  assert.ok(recallBody.includes('setChunkInput(loaded.chunkSize)'));
  assert.equal(/setLookInput|setDailyInput|lookahead|dailyLimit/.test(recallBody), false);
});

test('Recall touches the record, closes the drawer and logs counts only', () => {
  assert.ok(recallBody.includes('store.put(updated)'));
  assert.ok(recallBody.includes("logEvent('Recalled project: ' + record.chars + ' characters')"));
  assert.ok(recallBody.includes("setNotice('Project recalled. Press Start Reading to continue.')"));
  const logs = [...recallBody.matchAll(/logEvent\(([^\n]*?)\)/g)].map((match) => match[1]);
  assert.equal(logs.some((line) => /record\.(text|title)/.test(line)), false);
});

test('neither Recall nor the reset touches the audio cache', () => {
  assert.equal(/services\.cache|setCacheSize|handleClearCache|cache\.clear/.test(recallBody + resetBody), false);
});

test('the reset drops loaded audio, notes, maps and the scheduler', () => {
  assert.ok(resetBody.includes('schedulerRef.current.cancel();'));
  assert.ok(resetBody.includes('schedulerRef.current = null;'));
  assert.ok(resetBody.includes('readySeenRef.current = [];'));
  assert.ok(resetBody.includes('lastPlayheadRef.current = null;'));
  assert.ok(resetBody.includes("setSchedState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] })"));
  assert.ok(resetBody.includes("setJobError('');"));
  assert.ok(resetBody.includes('playerEngineRef.current.reset();'));
  assert.equal(resetBody.includes('playerEngineRef.current.stop()'), false);
  assert.ok(resetBody.includes('mapRef.current.clear();'));
  assert.ok(resetBody.includes('setPauseNotes({});'));
  assert.ok(resetBody.includes('setChunkNotes({});'));
  assert.ok(resetBody.includes('setSelIcon(null);'));
  assert.ok(resetBody.includes('stopSelectionAudio();'));
});

test('Recall is disabled while reading and while the clip editor is open', () => {
  assert.ok(src.includes("'Stop reading to recall a project.'"));
  assert.ok(src.includes("'Close the clip editor to recall a project.'"));
  assert.ok(src.includes("playerState.status === 'playing' || playerState.status === 'paused'"));
  assert.ok(src.includes("schedState.state === 'generating' || schedState.state === 'paused'"));
  assert.ok(src.includes("editorOpen ? 'Close the clip editor to recall a project.'"));
});

test('both inline confirmations are row-local and can be cancelled', () => {
  assert.ok(card.includes('data-project-confirm=""'));
  assert.ok(card.includes("closest('[data-project-confirm]')") === false);
  assert.ok(rootLine.includes("closest('[data-project-confirm]')"));
  assert.ok(rootLine.includes('e.key === \'Escape\' && projectConfirm'));
  assert.ok(confirmBody.includes('}, 8000);'));
  assert.ok(confirmBody.includes('clearTimeout(confirmTimerRef.current)'));
  assert.ok(confirmBody.includes('setProjectConfirm(next);'));
  assert.ok(card.includes("startProjectConfirm({ kind: 'recall', id: record.id })"));
  assert.ok(card.includes("startProjectConfirm({ kind: 'forget', id: record.id })"));
  assert.ok(card.includes("startProjectConfirm({ kind: 'forgetAll', id: null })"));
  assert.ok(card.includes('Forget this project? Its audio stays in the cache.'));
  assert.ok(card.includes("'Forget all ' + projectList.length + ' projects? Audio stays in the cache.'"));
});

test('there is no modal, alert or native confirm in the new code', () => {
  const added = countBody + resetBody + confirmBody + promptBody + recallBody + card;
  assert.equal(/alert\s*\(/.test(added), false);
  assert.equal(/confirm\s*\(/.test(added), false);
  assert.equal(/modal/i.test(added), false);
});

test('Forget removes only its record and Forget all has an empty-list reason', () => {
  const forgetBody = between('  const forgetProject = async (record) => {', '  const panelClass = (id, extra) =>');
  assert.ok(forgetBody.includes('removeRecord(projectList, record.id)'));
  assert.ok(forgetBody.includes('store.remove(record.id)'));
  assert.ok(card.includes('No saved projects to forget.'));
  assert.ok(card.includes("title={projectList.length ? 'Remove every saved project."));
});

test('the phone rules wrap rows and keep 44px tap targets', () => {
  assert.ok(css.includes('.drawer .settings-row.project-row { align-items: flex-start; gap: 8px 12px; flex-wrap: wrap;'));
  assert.ok(css.includes('.drawer .project-row .helper { overflow-wrap: anywhere; min-width: 0; }'));
  assert.ok(css.includes('.drawer .project-btn { flex: 0 0 auto; min-width: 64px; min-height: 32px; }'));
  assert.ok(css.includes('.drawer .project-btn { min-height: 44px; min-width: 64px; }'));
});

test('every new name has a definition and a use', () => {
  const names = ['projectCacheCounts', 'cachedCountTokenRef', 'cacheSizeSeenRef', 'projectConfirm',
    'confirmTimerRef', 'recallWorkBlocked', 'recallBlockReason', 'recallReason', 'recallPrompt',
    'recallProject', 'forgetProject', 'forgetAllProjects', 'cancelProjectConfirm',
    'startProjectConfirm', 'resetForNewText'];
  for (const name of names) {
    const uses = (src.match(new RegExp('\\b' + name + '\\b', 'g')) || []).length;
    assert.ok(uses >= 2, name + ' appears ' + uses + ' time(s)');
  }
});

const newProjectBody = between('  const newProject = () => {', '  const panelClass = (id, extra) =>');
const clearBody = between('  const handleClearText = () => {', '  const handleDropFile = (e) => {');
const plusButton = between('<button className="icon-btn" aria-label="New project"', '<button className="icon-btn" title="Clear text"');

test('both entry points call newProject', () => {
  assert.ok(card.includes('onClick={newProject}'));
  assert.ok(plusButton.includes('onClick={newProject}'));
  assert.equal((src.match(/onClick=\{newProject\}/g) || []).length, 2);
});

test('newProject saves first, resets the session and touches no cache', () => {
  assert.ok(newProjectBody.includes("if (text !== '') saveCurrentProject();"));
  const save = newProjectBody.indexOf('saveCurrentProject();');
  const text = newProjectBody.indexOf("setText('');");
  const reset = newProjectBody.indexOf('resetForNewText();');
  assert.ok(save !== -1 && text !== -1 && reset !== -1);
  assert.ok(save < text);
  assert.ok(reset < text);
  assert.ok(newProjectBody.includes("if (storage) saveText(storage, '');"));
  assert.ok(newProjectBody.includes("setNotice('New project started. The previous one is in Settings > Projects.');"));
  assert.ok(newProjectBody.includes("logEvent('New project');"));
  assert.equal(/services\.cache|setCacheSize|handleClearCache|cache\.clear/.test(newProjectBody), false);
});

test('Clear saves the current text before clearing and keeps all its resets', () => {
  assert.ok(clearBody.startsWith("  const handleClearText = () => {\n    if (text !== '') saveCurrentProject();"));
  const save = clearBody.indexOf('saveCurrentProject();');
  const text = clearBody.indexOf("setText('');");
  assert.ok(save !== -1 && text !== -1 && save < text);
  assert.ok(clearBody.includes('mapRef.current.clear();'));
  assert.ok(clearBody.includes('setPauseNotes({});'));
  assert.ok(clearBody.includes('setSelIcon(null);'));
  assert.ok(clearBody.includes('stopSelectionAudio();'));
  assert.ok(clearBody.includes("if (storage) saveText(storage, '');"));
  assert.equal(/services\.cache|setCacheSize|handleClearCache|cache\.clear/.test(clearBody), false);
});

test('both entry points are disabled with the exact reasons', () => {
  assert.ok(src.includes("'Stop reading to start a new project.'"));
  assert.ok(src.includes("'Close the clip editor to start a new project.'"));
  assert.ok(src.includes('const newProjectReason = recallWorkBlocked ?'));
  assert.ok(src.includes("editorOpen ? 'Close the clip editor to start a new project.'"));
  assert.ok(card.includes('disabled={!!newProjectReason}'));
  assert.ok(plusButton.includes('disabled={!!newProjectReason}'));
  assert.ok(card.includes('title={newProjectReason ||'));
  assert.ok(plusButton.includes("title={newProjectReason || 'New project'}"));
  assert.ok(card.includes('{newProjectReason ? <span className="helper project-reason">'));
});

test('the plus button copies the icon-row markup and sits left of Clear', () => {
  assert.ok(plusButton.includes('aria-label="New project"'));
  assert.ok(plusButton.includes('className="icon-btn"'));
  assert.ok(plusButton.includes('width="16" height="16"'));
  assert.ok(plusButton.includes('stroke="currentColor"'));
  assert.ok(plusButton.includes('strokeWidth="2"'));
  assert.ok(plusButton.includes('<path d="M12 5v14M5 12h14"/>'));
  const plus = src.indexOf('<button className="icon-btn" aria-label="New project"');
  const clear = src.indexOf('<button className="icon-btn" title="Clear text"');
  assert.ok(plus !== -1 && clear !== -1 && plus < clear);
});

test('the two new names have a definition and a use', () => {
  for (const name of ['newProject', 'newProjectReason']) {
    const uses = (src.match(new RegExp('\\b' + name + '\\b', 'g')) || []).length;
    assert.ok(uses >= 2, name + ' appears ' + uses + ' time(s)');
  }
});
