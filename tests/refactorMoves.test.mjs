import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const chunkStrip = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');

test('ChunkStrip is defined only in src/ChunkStrip.jsx and App.jsx imports and renders it', () => {
  assert.ok(chunkStrip.includes('export default function ChunkStrip('), 'ChunkStrip must be exported from its own file');
  assert.ok(!app.includes('function ChunkStrip'), 'ChunkStrip must not be declared in App.jsx');
  assert.ok(app.includes("import ChunkStrip from './ChunkStrip.jsx';"), 'App.jsx imports ChunkStrip');
  assert.ok(app.includes('<ChunkStrip'), 'App.jsx renders ChunkStrip');
  assert.equal(app.includes('className="chunk-list"'), false, 'the chunk-list JSX is gone from App.jsx');
  assert.equal(app.includes('chunk-row'), false, 'the old row class is absent from App.jsx');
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
  assert.ok(projectsCard.includes('className="library-row settings-row project-row"'), 'the projects rows live in ProjectsCard.jsx');
});

test('DownloadFormatCard is defined only in src/DownloadFormatCard.jsx and App.jsx imports and renders it once', () => {
  const card = readFileSync(new URL('../src/DownloadFormatCard.jsx', import.meta.url), 'utf8');
  assert.ok(card.includes('export default function DownloadFormatCard('), 'DownloadFormatCard must be exported from its own file');
  assert.ok(!app.includes('function DownloadFormatCard'), 'DownloadFormatCard must not be declared in App.jsx');
  assert.ok(app.includes("import DownloadFormatCard from './DownloadFormatCard.jsx';"), 'App.jsx imports DownloadFormatCard');
  assert.equal((app.match(/<DownloadFormatCard/g) || []).length, 1, 'App.jsx renders DownloadFormatCard exactly once');
  // If the block were pasted back into App.jsx, the 'WAV format' absence assertion fails.
  assert.equal(app.includes('WAV format'), false, 'the Download format JSX is gone from App.jsx');
  assert.ok(card.includes('WAV format'), 'the card lives in DownloadFormatCard.jsx');
  assert.equal(/(useState|useEffect|useRef|useMemo)\s*\(/.test(card), false, 'DownloadFormatCard has no hooks');
});

test('StatusBar is defined only in src/StatusBar.jsx and App.jsx imports and renders it once', () => {
  const statusBar = readFileSync(new URL('../src/StatusBar.jsx', import.meta.url), 'utf8');
  assert.ok(statusBar.includes('export default function StatusBar('), 'StatusBar must be exported from its own file');
  assert.ok(!app.includes('function StatusBar'), 'StatusBar must not be declared in App.jsx');
  assert.ok(app.includes("import StatusBar from './StatusBar.jsx';"), 'App.jsx imports StatusBar');
  assert.equal((app.match(/<StatusBar/g) || []).length, 1, 'App.jsx renders StatusBar exactly once');
  // If the block were pasted back into App.jsx, the 'statusbar' absence assertion fails.
  assert.equal(app.includes('statusbar'), false, 'the status bar JSX is gone from App.jsx');
  assert.ok(statusBar.includes('statusbar'), 'the status bar lives in StatusBar.jsx');
  assert.equal(/(useState|useEffect|useRef|useMemo)\s*\(/.test(statusBar), false, 'StatusBar has no hooks');
});

test('ApiKeyCard is defined only in src/ApiKeyCard.jsx and App.jsx imports and renders it once', () => {
  const card = readFileSync(new URL('../src/ApiKeyCard.jsx', import.meta.url), 'utf8');
  assert.ok(card.includes('export function ApiKeyCard('), 'ApiKeyCard must be exported from its own file');
  assert.ok(!app.includes('function ApiKeyCard'), 'ApiKeyCard must not be declared in App.jsx');
  assert.ok(app.includes("import { ApiKeyCard } from './ApiKeyCard.jsx';"), 'App.jsx imports ApiKeyCard');
  assert.equal((app.match(/<ApiKeyCard/g) || []).length, 1, 'App.jsx renders ApiKeyCard exactly once');
  // If the block were pasted back into App.jsx, the api-key-input absence assertion fails.
  assert.equal(app.includes('className="api-key-input"'), false, 'the API key JSX is gone from App.jsx');
  assert.ok(card.includes('className="api-key-input"'), 'the card lives in ApiKeyCard.jsx');
  assert.equal(/(useState|useEffect|useRef|useMemo)\s*\(/.test(card), false, 'ApiKeyCard has no hooks');
});

test('ChunkSizeCard is defined only in src/ChunkSizeCard.jsx and App.jsx imports and renders it once', () => {
  const card = readFileSync(new URL('../src/ChunkSizeCard.jsx', import.meta.url), 'utf8');
  assert.ok(card.includes('export function ChunkSizeCard('), 'ChunkSizeCard must be exported from its own file');
  assert.ok(!app.includes('function ChunkSizeCard'), 'ChunkSizeCard must not be declared in App.jsx');
  assert.ok(app.includes("import { ChunkSizeCard } from './ChunkSizeCard.jsx';"), 'App.jsx imports ChunkSizeCard');
  assert.equal((app.match(/<ChunkSizeCard/g) || []).length, 1, 'App.jsx renders ChunkSizeCard exactly once');
  // If the block were pasted back into App.jsx, the Chunk size absence assertion fails.
  assert.equal(app.includes('aria-label="Chunk size"'), false, 'the Chunk size JSX is gone from App.jsx');
  assert.ok(card.includes('aria-label="Chunk size"'), 'the card lives in ChunkSizeCard.jsx');
  assert.equal(/(useState|useEffect|useRef|useMemo)\s*\(/.test(card), false, 'ChunkSizeCard has no hooks');
});

test('TextIconRow is defined only in src/TextIconRow.jsx and App.jsx imports and renders it once', () => {
  const textIconRow = readFileSync(new URL('../src/TextIconRow.jsx', import.meta.url), 'utf8');
  const playerBar = readFileSync(new URL('../src/PlayerBar.jsx', import.meta.url), 'utf8');
  assert.ok(textIconRow.includes('export function TextIconRow('), 'TextIconRow must be exported from its own file');
  assert.ok(!app.includes('function TextIconRow'), 'TextIconRow must not be declared in App.jsx');
  assert.ok(app.includes("import { TextIconRow } from './TextIconRow.jsx';"), 'App.jsx imports TextIconRow');
  assert.equal((app.match(/<TextIconRow/g) || []).length, 1, 'App.jsx renders TextIconRow exactly once');
  // If the block were pasted back into App.jsx, the start-text-btn absence assertion fails.
  assert.equal(app.includes('start-text-btn'), false, 'the icon row JSX is gone from App.jsx');
  assert.ok(!textIconRow.includes('start-text-btn'), 'the icon row holds only the hidden file input');
  assert.ok(playerBar.includes('start-bar-btn'), 'the start button lives in PlayerBar.jsx');
  assert.ok(playerBar.includes('<span className="start-label">Narrate</span>'), 'the player bar button reads Narrate');
  assert.equal(/(useState|useEffect|useRef|memo|fetch|requestSpeech)\s*\(/.test(textIconRow), false, 'TextIconRow has no hooks or network calls');
});
