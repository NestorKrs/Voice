import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const theme = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');
const appCss = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const PALETTE = {
  '--bg-app': '#0e1013',
  '--bg-panel': '#15181c',
  '--bg-card': '#202636',
  '--bg-raised': '#1c2025',
  '--line': '#262b32',
  '--text': '#e9e7e2',
  '--muted': '#8d97ab',
  '--accent': '#4fa9a2',
  '--accent-hover': '#62bdb5',
  '--accent-fill': 'color-mix(insrgb,#4fa9a216%,transparent)',
  '--coral': '#ff6f6f',
  '--coral-fill': 'rgba(255,111,111,0.16)',
};

function rootBlock(css) {
  const match = css.match(/:root\s*\{([^}]*)\}/);
  assert.ok(match, ':root block not found in theme.css');
  return match[1];
}

function declarations(block) {
  const out = {};
  for (const part of block.split(';')) {
    const eq = part.indexOf(':');
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    if (!name.startsWith('--')) continue;
    out[name] = part.slice(eq + 1).trim().replace(/\s+/g, '').toLowerCase();
  }
  return out;
}

function channel(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function relativeLuminance(hex) {
  const [r, g, b] = channel(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground, background) {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

test('theme.css :root declares every palette variable with its exact value', () => {
  const decls = declarations(rootBlock(theme));
  for (const [name, expected] of Object.entries(PALETTE)) {
    assert.ok(name in decls, `${name} is missing from :root`);
    assert.equal(decls[name], expected, `${name} should be ${expected}, found ${decls[name]}`);
  }
});

test('text, muted, accent and coral reach 4.5:1 on --bg-panel and --bg-app', () => {
  const decls = declarations(rootBlock(theme));
  const foregrounds = ['--text', '--muted', '--accent', '--coral'];
  for (const name of foregrounds) {
    for (const bg of ['--bg-panel', '--bg-app']) {
      const ratio = contrast(decls[name], decls[bg]);
      assert.ok(ratio >= 4.5, `${name} on ${bg} is ${ratio.toFixed(2)}:1, below the 4.5 minimum`);
    }
  }
});

test('--bg-app is dark but not black (relative luminance between 0.005 and 0.03)', () => {
  const decls = declarations(rootBlock(theme));
  const value = relativeLuminance(decls['--bg-app']);
  assert.ok(value > 0.005 && value < 0.03, `--bg-app luminance is ${value}, outside 0.005-0.03`);
});

test('the :root block contains no pure black', () => {
  const block = rootBlock(theme);
  assert.ok(!/#000(?![0-9a-f])/i.test(block), ':root contains #000');
  assert.ok(!/#000000/i.test(block), ':root contains #000000');
});

test('.mixer-panel declares --mixer-coral as var(--coral)', () => {
  const match = appCss.match(/\.mixer-panel\s*\{([^}]*)\}/);
  assert.ok(match, '.mixer-panel rule not found in App.css');
  const decls = declarations(match[1]);
  assert.equal(decls['--mixer-coral'], 'var(--coral)', `--mixer-coral is ${decls['--mixer-coral']}, expected var(--coral)`);
});

test('the older variable names still exist with their roles', () => {
  const decls = declarations(rootBlock(theme));
  for (const name of ['--bg', '--panel', '--accent-text', '--danger', '--disabled', '--ease', '--font']) {
    assert.ok(name in decls, `${name} was removed from :root`);
  }
});