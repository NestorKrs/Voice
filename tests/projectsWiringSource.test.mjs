import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

function between(startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing ' + startMarker);
  const end = src.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, 'missing ' + endMarker);
  return src.slice(start, end);
}

const saveBody = between('  const saveCurrentProject = async () => {', '  useEffect(() => {\n    refreshProjectList();');
const refreshBody = between('  const refreshProjectList = async () => {', '  const saveCurrentProject = async () => {');
const startBody = between('  const handleStart = async () => {', '  const handleResume = async () => {');

test('App imports the project modules', () => {
  assert.ok(src.includes("import { createProjectStore } from './projectStore.js';"));
  assert.ok(src.includes("import { makeRecord, projectId, upsertRecord, touchRecord, removeRecord, formatDate } from './projectHistory.js';"));
  assert.ok(src.includes("import { chunkText, cleanText } from './textPipeline.js';"));
});

test('project store is created once, lazily, inside the saving function', () => {
  assert.ok(src.includes('const projectStoreRef = useRef(null);'));
  assert.equal((saveBody.match(/createProjectStore\(\)/g) || []).length, 1);
  assert.ok(saveBody.includes('projectStoreRef.current = createProjectStore();'));
  assert.match(saveBody, /try \{[\s\S]*catch \(e\)/);
  assert.ok(saveBody.includes('setNotice(m);'));
  assert.ok(saveBody.includes('logEvent(m);'));
});

test('save builds a record from the current text and settings and skips empty text', () => {
  assert.ok(saveBody.includes("if (cleanText(text) === '') return;"));
  assert.ok(saveBody.includes('provider: provider.id'));
  assert.ok(saveBody.includes("voice: settings.voice || ''"));
  assert.ok(saveBody.includes('chunkSize: settings.chunkSize'));
  assert.ok(saveBody.includes('now: Date.now()'));
});

test('save upserts before put and logs counts but never text or title', () => {
  assert.ok(saveBody.includes('upsertRecord(await store.list(), record)'));
  assert.ok(saveBody.indexOf('upsertRecord(') < saveBody.indexOf('store.put('));
  assert.equal(/record\.(text|title)/.test(saveBody), false);
  const logs = [...saveBody.matchAll(/logEvent\(([^\n]*?)\)/g)].map((match) => match[1]);
  assert.deepEqual(logs, [
    "'Saved project: ' + record.chars + ' characters'",
    "'Project history is full: dropped ' + evicted.length + ' oldest'",
    'm',
  ]);
});

test('project list is refreshed on mount and after every save', () => {
  assert.ok(src.includes('const [projectList, setProjectList] = useState([]);'));
  assert.ok(refreshBody.includes('await store.list()'));
  assert.ok(refreshBody.includes('setProjectList(Array.isArray(list) ? list : []);'));
  assert.ok(refreshBody.includes('catch (e)'));
  assert.ok(refreshBody.includes("logEvent(e && e.message ? e.message : 'error');"));
  const mount = '  useEffect(() => {\n    refreshProjectList();\n  }, []);';
  assert.ok(src.includes(mount));
  assert.ok(src.indexOf('const refreshProjectList') < src.indexOf(mount));
  assert.ok(saveBody.includes('refreshProjectList();'));
});

test('handleStart calls save fire-and-forget after its check and before the scheduler starts', () => {
  assert.ok(startBody.includes('const saveCurrentProject = async () => {') === false);
  assert.equal((startBody.match(/saveCurrentProject\(\)/g) || []).length, 1);
  assert.equal(/await\s+saveCurrentProject\s*\(/.test(startBody), false);
  const check = startBody.indexOf('if (!services) return;');
  const call = startBody.indexOf('saveCurrentProject();');
  const start = startBody.indexOf('await sched.start();');
  assert.ok(check !== -1 && call !== -1 && start !== -1);
  assert.ok(check < call);
  assert.ok(call < start);
  const dropBody = between('  const handleDropFile = (e) => {', '  const handleLoadFile = (e) => {');
  const loadBody = between('  const handleLoadFile = (e) => {', '  const chunks = useMemo(() => chunkText(text, settings.chunkSize), [text, settings.chunkSize]);');
  assert.equal(dropBody.includes('saveCurrentProject'), false);
  assert.ok(loadBody.includes('saveCurrentProject'));
});
