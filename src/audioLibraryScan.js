// Recursive folder scan for the audio library. Pure apart from the directory
// handle it is given; no DOM, no imports.
import { MAX_DEPTH, MAX_FILES, isAudioName } from './audioLibrary.js';

export async function scanDirectory(handle, { maxDepth = MAX_DEPTH, maxFiles = MAX_FILES, signal } = {}) {
  const entries = [];
  const skipped = { nonAudio: 0, errors: 0 };
  let capped = false;

  const pushFile = async (child, parentPath, name) => {
    const path = parentPath ? parentPath + '/' + name : name;
    let file;
    try {
      file = await child.getFile();
    } catch (e) {
      skipped.errors += 1;
      return;
    }
    const entry = { id: path, name, path, size: file.size, lastModified: file.lastModified };
    Object.defineProperty(entry, 'handle', { value: child, enumerable: false, configurable: true });
    entries.push(entry);
  };

  const walk = async (directory, parentPath, depth) => {
    if (signal && signal.aborted) return;
    for await (const [name, child] of directory.entries()) {
      if (signal && signal.aborted) return;
      if (child.kind === 'directory') {
        if (depth < maxDepth) await walk(child, parentPath ? parentPath + '/' + name : name, depth + 1);
        continue;
      }
      if (!isAudioName(name)) {
        skipped.nonAudio += 1;
        continue;
      }
      if (entries.length >= maxFiles) {
        capped = true;
        return;
      }
      await pushFile(child, parentPath, name);
    }
  };

  await walk(handle, '', 0);
  return { entries, capped, skipped };
}