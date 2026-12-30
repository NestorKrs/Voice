// Prepares one add batch. Files are identified by name, size and lastModified;
// a repeat within the batch reuses the first decoded item, so one batch never
// decodes or counts the same file twice.
export async function prepareBatch(files, { load, cached, nextSourceId, reject }) {
  const pending = new Map();
  const items = [];
  const failures = [];
  for (const file of files || []) {
    const reason = reject ? reject(file) : null;
    if (reason) { failures.push(reason); continue; }
    const signature = file.name + '|' + file.size + '|' + file.lastModified;
    const reused = pending.get(signature) || cached(file);
    if (reused) {
      items.push({ name: file.name, size: file.size, seconds: reused.seconds, channels: reused.channels, rate: reused.rate, file, sourceId: reused.sourceId, reused: true });
      continue;
    }
    try {
      const loaded = await load(file);
      const item = {
        name: loaded.name, size: file.size, seconds: loaded.seconds,
        channels: loaded.channels, rate: loaded.sampleRate, file,
        sourceId: 'src-' + nextSourceId(),
        reused: false,
      };
      pending.set(signature, item);
      items.push(item);
    } catch (e) { failures.push(e.message); }
  }
  return { items, failures };
}