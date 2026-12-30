import { sendToBlender } from './send.js';

export async function pushStems({ stems, onLog }) {
  let frame;
  // Blender's channel 1 is at the bottom, so send the bottom lane first and voice last.
  for (const stem of [...stems].reverse()) {
    const result = await sendToBlender({
      getClip: async () => ({ ...stem, marker: stem.name === 'mix-voice' }),
      onLog,
      extra: frame === undefined ? {} : { frame },
    });
    if (!result) return;
    frame = frame ?? result.frame;
  }
}