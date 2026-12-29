import { pushToBlender } from './bridge.js';
import { nameFromText } from '../clipSlices.js';
import { stripDirectives } from '../directives.js';
import { sentenceMarks } from './sentenceMarks.js';

let busy = false;

export async function sendToBlender({ getClip, onLog, extra = {} }) {
  if (busy) return null;
  busy = true;
  try {
    onLog('Sending to Blender...');
    const { wav, text = '', name, marker = true } = await getClip();
    const clipName = name || nameFromText(stripDirectives(text)) || 'voice';
    const label = marker ? clipName.replaceAll('-', ' ') : '';
    const marks = text ? await sentenceMarks(wav, stripDirectives(text)) : [];
    const result = await pushToBlender({ wav, name: clipName, text: label, extra: marks.length ? { ...extra, marks: JSON.stringify(marks) } : extra });
    onLog(result.replaced ? 'Replaced in Blender' : 'Sent to Blender');
    return result;
  } catch (e) {
    onLog(`Push to Blender failed: ${e.message}`);
    return null;
  } finally {
    busy = false;
  }
}