import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const chunkList = readFileSync(new URL('../src/ChunkList.jsx', import.meta.url), 'utf8');

test('ChunkList is defined only in src/ChunkList.jsx and App.jsx imports and renders it', () => {
  assert.ok(chunkList.includes('export default function ChunkList('), 'ChunkList must be exported from its own file');
  assert.ok(!app.includes('function ChunkList'), 'ChunkList must not be declared in App.jsx');
  assert.ok(app.includes("import ChunkList from './ChunkList.jsx';"), 'App.jsx imports ChunkList');
  assert.ok(app.includes('<ChunkList'), 'App.jsx renders ChunkList');
  assert.equal(app.includes('className="chunk-list"'), false, 'the chunk-list JSX is gone from App.jsx');
});

test('PlayerBar is defined only in src/PlayerBar.jsx and App.jsx imports and renders it', () => {
  const playerBar = readFileSync(new URL('../src/PlayerBar.jsx', import.meta.url), 'utf8');
  assert.ok(playerBar.includes('export default function PlayerBar('), 'PlayerBar must be exported from its own file');
  assert.ok(!app.includes('function PlayerBar'), 'PlayerBar must not be declared in App.jsx');
  assert.ok(app.includes("import PlayerBar from './PlayerBar.jsx';"), 'App.jsx imports PlayerBar');
  assert.ok(app.includes('<PlayerBar'), 'App.jsx renders PlayerBar');
  assert.equal(app.includes('<footer className="playerbar">'), false, 'the playerbar footer JSX is gone from App.jsx');
  assert.ok(playerBar.includes('<footer className="playerbar">'), 'the footer lives in PlayerBar.jsx');
});

test('ProjectsCard is defined only in src/ProjectsCard.jsx and App.jsx imports and renders it', () => {
  const projectsCard = readFileSync(new URL('../src/ProjectsCard.jsx', import.meta.url), 'utf8');
  assert.ok(projectsCard.includes('export default function ProjectsCard('), 'ProjectsCard must be exported from its own file');
  assert.ok(!app.includes('function ProjectsCard'), 'ProjectsCard must not be declared in App.jsx');
  assert.ok(app.includes("import ProjectsCard from './ProjectsCard.jsx';"), 'App.jsx imports ProjectsCard');
  assert.ok(app.includes('<ProjectsCard'), 'App.jsx renders ProjectsCard');
  assert.equal(app.includes('className="settings-card projects-card"'), false, 'the projects card JSX is gone from App.jsx');
  assert.ok(projectsCard.includes('className="settings-card projects-card"'), 'the projects card lives in ProjectsCard.jsx');
});
