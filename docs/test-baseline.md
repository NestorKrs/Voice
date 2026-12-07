# Test Baseline (batch 20261207-7 task 1)

## npm test summary
tests 1476, pass 1473, fail 3, cancelled 0, skipped 0

## Failing test error blocks
**mixerBarHiddenSource.test.mjs**: `ENOENT: no such file or directory, open '/root/src/App.jsx'` at line 6
**mixerKeysSource.test.mjs**: `ENOENT: no such file or directory, open '/root/src/MixerPanel.jsx'` at line 6
**mixerLayoutFixSource.test.mjs**: `ENOENT: no such file or directory, open '/root/src/MixerPanel.jsx'` at line 6

## Path-building lines in failing tests
mixerBarHiddenSource:6 `resolve('src/App.jsx')`, :7 `resolve('src/App.css')`
mixerKeysSource:6 `resolve('src/MixerPanel.jsx')`, :7 `resolve('src/App.jsx')`
mixerLayoutFixSource:6 `resolve('src/MixerPanel.jsx')`, :7 `resolve('src/App.css')`

## Answers
**A) Exact paths read:** All three use `resolve('src/<file>')` which at runtime becomes `/root/src/<file>` (cwd-dependent).
**B) Why it fails:** `resolve()` uses `process.cwd()` (`/root` in sandbox), not the project root (`/workspace/voice`).
**C) Pass on owner's laptop:** UNPROVEN — depends on their cwd when running `npm test`.
**D) Passing tests' pattern:** `version.test.mjs` uses `new URL('../src/<file>', import.meta.url)`. `auditLeftoversSource.test.mjs` uses `join(dirname(fileURLToPath(import.meta.url)), '../src/<file>')`. Both are path-independent (anchor to test file location).