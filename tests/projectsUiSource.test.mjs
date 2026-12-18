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
const recallBody = between('  const recallProject = async (record) => {', '  const forgetProject = async (record) => {');
const card = readFileSync(new URL('../src/ProjectsCard.jsx', import.meta.url), 'utf8');
const rootStart = src.indexOf('<div ref={appRef} className={`app ');
const rootLine = src.slice(rootStart, src.indexOf('      <header className="topbar">'));

test('the projects card reuses the settings-card markup with one text-button family', () => {
  assert.ok(card.includes('<section className="settings-card projects-card">'));
  assert.ok(card.includes('className="settings-row project-row"'));
  assert.ok(card.includes('className="row-text"'));
  assert.ok(card.includes('className="project-list"'));
  assert.ok(card.includes('className="project-foot-row"'));
  assert.ok(card.includes('className="btn-primary project-btn"'));
  assert.equal((card.match(/project-btn/g) || []).length >= 3, true);
  assert.equal(card.includes('segmented-text-button'), false);
  assert.equal(card.includes('<svg'), false);
  assert.equal(/section-title|row-divider|bordered-picker/.test(card), false);
});

test('the Cache card is gone and the size shows once in the card footer', () => {
  assert.equal(src.includes('row-label">Cache ('), false);
  assert.equal((card.match(/Audio cache: /g) || []).length, 1);
  assert.ok(card.includes('<div className="footnote project-cache-line">Audio cache: {(cacheSize / 1024 / 1024).toFixed(2)} MB</div>'));
  assert.equal((src.match(/handleClearCache/g) || []).length, 3, 'handleClearCache declared once and passed to ProjectsCard (name + value)');
  assert.equal((card.match(/handleClearCache/g) || []).length, 2, 'declared as a prop and used once in the projects card');
});

test('the card footer row is two 50/50 buttons with the drawer danger states', () => {
  const footStart = card.indexOf('<div className="project-foot-row">');
  const footEnd = card.indexOf('<div className="footnote projects-note"', footStart);
  const foot = card.slice(footStart, footEnd);
  assert.equal((foot.match(/<button/g) || []).length, 2);
  assert.ok(foot.includes('className="btn-danger"'));
  assert.ok(foot.includes('>Forget all</button>'));
  assert.ok(foot.includes('>Clear cache</button>'));
  assert.ok(css.includes('.drawer .project-foot-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }'));
  assert.ok(css.includes('.drawer .project-foot-row button { width: auto; min-width: 0; min-height: 32px; padding: 8px 12px; }'));
});

test('the note text is the new sentence, once, and the old sentence is gone', () => {
  assert.equal((card.match(/Stored in this browser only\./g) || []).length, 1);
  assert.equal(src.includes('Saved projects keep your text in this browser only.'), false);
  const sectionOpen = card.indexOf('<section className="settings-card projects-card">');
  const sectionClose = card.indexOf('</section>', sectionOpen);
  assert.ok(sectionOpen > 0, 'ProjectsCard opens the settings-card projects-card section');
  assert.ok(sectionClose > sectionOpen, 'ProjectsCard closes the section element');
  assert.equal(card.lastIndexOf('</section>'), sectionClose, 'the ProjectsCard close is the last section close');
  assert.ok(card.slice(sectionClose).match(/<\/section>\s*\)\s*;/), 'the section close is followed by the component return close');
});

test('each row shows the title, date, characters, provider label and voice', () => {
  assert.ok(card.includes('{record.title}'));
  assert.ok(card.includes('formatDate(record.savedAt)'));
  assert.ok(card.includes('{record.chars} characters'));
  assert.ok(card.includes('providerLabel(source)'));
  assert.ok(card.includes("record.voice || 'default voice'"));
});

test('the cached count is lazy, sequential, cancellable and keyed by project', () => {
  assert.ok(countBody.includes('getProvider(allProviders(customProviders), record.provider)'));
  assert.ok(countBody.includes('chunkText(record.text, record.chunkSize)'));
  assert.ok(countBody.includes('services.makeKey({ text: chunk, voice: record.voice, provider: p })'));
  assert.equal((countBody.match(/services\.cache\.has\(/g) || []).length, 2);
  assert.ok(countBody.includes('hasPauses(chunk)'));
  assert.ok(countBody.includes('extractPauses(chunk).clean'));
  assert.ok(countBody.includes('for (const record of projectList)'));
  assert.ok(countBody.includes('for (const chunk of list)'));
  assert.ok(countBody.includes('}, [drawerOpen, projectList, cacheSize, customProviders]);'));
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

test('Recall is one press and saves the current text before loading the record', () => {
  assert.equal(src.includes('const recallPrompt = (record) => {'), false);
  assert.equal(src.includes('Replace the current text?'), false);
  assert.equal((card.match(/onClick={cancelProjectConfirm}>Keep/g) || []).length, 1);
  assert.equal(card.includes('Forget this project?'), false);
  assert.ok(card.includes('onClick={() => recallProject(record)}'));
  assert.ok(card.includes('onClick={() => forgetProject(record)}'));
  assert.equal(card.includes("startProjectConfirm({ kind: 'recall'"), false);
  assert.equal(card.includes("startProjectConfirm({ kind: 'forget'"), false);
  assert.ok(recallBody.includes("if (text !== '') saveCurrentProject();"));
  const save = recallBody.indexOf('saveCurrentProject();');
  const load = recallBody.indexOf('setText(record.text);');
  assert.ok(save !== -1 && load !== -1 && save < load);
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
  assert.ok(recallBody.includes("setNotice('Project recalled. Press Narrate to continue.')"));
  assert.equal(recallBody.includes('Press Start Reading'), false);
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
  assert.ok(resetBody.includes("resetSchedToIdle();"));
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

test('only Forget all keeps an inline confirmation, and it can be cancelled', () => {
  assert.ok(rootLine.includes("closest('[data-project-confirm]')"));
  assert.ok(rootLine.includes('e.key === \'Escape\' && projectConfirm'));
  assert.ok(confirmBody.includes('}, 8000);'));
  assert.ok(confirmBody.includes('clearTimeout(confirmTimerRef.current)'));
  assert.ok(confirmBody.includes('setProjectConfirm(next);'));
  assert.ok(card.includes("startProjectConfirm({ kind: 'forgetAll', id: null })"));
  assert.ok(card.includes('Forget this project? Its audio stays in the cache.') === false);
  assert.ok(card.includes("'Forget all ' + projectList.length + ' projects? Audio stays in the cache.'"));
});

test('there is no modal, alert or native confirm in the new code', () => {
  const added = countBody + resetBody + confirmBody + recallBody + card;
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
  assert.ok(css.includes('.drawer .project-btn { flex: 0 0 auto; width: auto; min-width: 64px; min-height: 32px; padding: 8px 12px; }'));
  assert.ok(css.includes('.drawer .project-btn { min-height: 44px; min-width: 64px; padding: 10px 12px; }'));
});

test('every new name has a definition and a use', () => {
  const names = ['projectCacheCounts', 'cachedCountTokenRef', 'cacheSizeSeenRef', 'projectConfirm',
    'confirmTimerRef', 'recallWorkBlocked', 'recallBlockReason', 'recallReason',
    'recallProject', 'forgetProject', 'forgetAllProjects', 'cancelProjectConfirm',
    'startProjectConfirm', 'resetForNewText'];
  for (const name of names) {
    const uses = (src.match(new RegExp('\\b' + name + '\\b', 'g')) || []).length;
    assert.ok(uses >= 2, name + ' appears ' + uses + ' time(s)');
  }
});

const newProjectBody = between('  const newProject = () => {', '  const panelClass = (id, extra) =>');
const clearBody = between('  const handleClearText = () => {', '  const handleDropFile = (e) => {');
const newProjectButtonStart = card.indexOf('<button type="button" className="btn-primary project-btn"');
const newProjectButton = card.slice(newProjectButtonStart, card.indexOf('</button>', newProjectButtonStart) + '</button>'.length);

test('the Text panel has exactly one New project button and it calls newProject', () => {
  assert.ok(card.includes('onClick={newProject}'));
  assert.ok(newProjectButton.includes('onClick={newProject}'));
  assert.equal((card.match(/onClick=\{newProject\}/g) || []).length, 1);
  assert.equal(src.includes('aria-label="New project"'), false);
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

test('the one New project button is disabled with the exact reason in its title', () => {
  assert.ok(src.includes("'Stop reading to start a new project.'"));
  assert.ok(src.includes("'Close the clip editor to start a new project.'"));
  assert.ok(src.includes('const newProjectReason = recallWorkBlocked ?'));
  assert.ok(src.includes("editorOpen ? 'Close the clip editor to start a new project.'"));
  assert.ok(card.includes('disabled={!!newProjectReason}'));
  assert.ok(newProjectButton.includes('disabled={!!newProjectReason}'));
  assert.ok(card.includes('title={newProjectReason ||'));
  assert.ok(card.includes('Stop reading to start a new project.') === false);
  assert.ok(card.includes('Start a new project.') === false);
});

test('the New project button keeps the drawer button states and never moves', () => {
  assert.ok(newProjectButton.includes('className="btn-primary project-btn"'));
  assert.ok(css.includes('.drawer .project-btn { flex: 0 0 auto; width: auto;'));
  assert.ok(css.includes('.drawer .btn-primary { color: #0b0d0f; background: var(--accent);'));
  assert.ok(css.includes('.drawer button:hover:not(:disabled)'));
  assert.ok(!css.includes('.drawer .segmented-text-button:focus-visible'), 'the segmented button has no focus ring');
  assert.ok(css.includes('*:focus, *:focus-visible { outline: none !important; }'), 'the safety rule removes every ring');
});

test('the note text is the last line inside the Projects card', () => {
  assert.ok(card.includes('<div className="footnote projects-note" data-project-confirm="">'));
  const sectionOpen = card.indexOf('<section className="settings-card projects-card">');
  const sectionClose = card.indexOf('</section>', sectionOpen);
  assert.ok(sectionOpen > 0, 'ProjectsCard opens the settings-card projects-card section');
  assert.ok(sectionClose > sectionOpen, 'ProjectsCard closes the section element');
  assert.equal(card.lastIndexOf('</section>'), sectionClose, 'the ProjectsCard close is the last section close');
  assert.ok(card.slice(sectionClose).match(/<\/section>\s*\)\s*;/), 'the section close is followed by the component return close');
  assert.ok(css.includes('.drawer .projects-card .projects-note { margin: 0; }'));
});

test('the fullscreen play button is a sibling of the exit button, not inside .playerbar', () => {
  const play = src.indexOf('className={\'icon-btn fullscreen-play\'');
  const exit = src.indexOf('className="icon-btn fullscreen-exit"');
  const bar = src.indexOf('<PlayerBar');
  assert.ok(play !== -1 && exit !== -1 && bar !== -1);
  assert.ok(play < bar, 'the fullscreen play button must render above the playerbar');
  assert.ok(Math.abs(play - exit) < 2000, 'the play button sits next to the exit button');
  const start = css.indexOf('.fullscreen-play {');
  assert.notEqual(start, -1, 'missing the fullscreen play rule');
  const rule = css.slice(start, css.indexOf('}', start));
  assert.ok(rule.includes('transition: none;'));
  assert.ok(rule.includes('animation: none;'));
  assert.ok(rule.includes('position: fixed;'));
  assert.equal(css.includes('.app.text-fullscreen-mode .playerbar .play-primary {'), false);
});

test('the Left/Right seek handler shares the Space guards and calls nudgeTarget', () => {
  const nudge = between('  seekNudgeRef.current = (event) => {', '  useEffect(() => {\n    const onKeyDown = (event) => seekNudgeRef.current?.(event);');
  assert.ok(nudge.includes('if (event.ctrlKey || event.metaKey || event.altKey) return;'));
  assert.ok(nudge.includes("if (tag === 'INPUT') return;"));
  assert.ok(nudge.includes("if (tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;"));
  assert.ok(nudge.includes("if (target.closest('.slash-menu')) return;"));
  assert.ok(nudge.includes('const next = nudgeTarget(from, snapshot.duration, delta);'));
  assert.ok(nudge.includes('playerEngineRef.current?.seek(next);'));
  assert.ok(nudge.includes('event.preventDefault();'));
  assert.ok(src.includes("import { nudgeTarget } from './seekNudge.js';"));
});

test('the two new names have a definition and a use', () => {
  for (const name of ['newProject', 'newProjectReason']) {
    const uses = (src.match(new RegExp('\\b' + name + '\\b', 'g')) || []).length;
    assert.ok(uses >= 2, name + ' appears ' + uses + ' time(s)');
  }
});
