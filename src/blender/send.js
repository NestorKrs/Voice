import { pushToBlender } from './bridge.js';
import { nameFromText } from '../clipSlices.js';
import { stripDirectives } from '../directives.js';

let busy = false;

export async function sendToBlender({ getClip, onLog }) {
  if (busy) return;
  busy = true;
  try {
    onLog('Sending to Blender...');
    const { wav, text = '', name } = await getClip();
    const clipName = name || nameFromText(stripDirectives(text)) || 'voice';
    await pushToBlender({ wav, name: clipName, text: clipName.replaceAll('-', ' ') });
    onLog('Sent to Blender');
  } catch (e) {
    onLog(`Push to Blender failed: ${e.message}`);
  } finally {
    busy = false;
  }
}
