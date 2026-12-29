import { sendToBlender } from './send.js';

export async function pushAll({ items, getClip, onLog }) {
  let follow;
  for (let i = 0; i < items.length; i += 1) {
    const result = await sendToBlender({
      getClip: () => getClip(items[i]),
      onLog,
      extra: follow === undefined ? {} : { follow },
    });
    if (!result) {
      onLog(`Push all stopped at ${i + 1} of ${items.length}`);
      return;
    }
    follow = result.end;
  }
}