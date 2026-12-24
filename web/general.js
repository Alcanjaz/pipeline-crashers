// What the general says outside the intro. He is a machine too, and bitter that the humans left.
// The voice mumbles, so the same words are always on screen as well.
import { speak } from './voice.js';

/** One for each cleared wave, in order, then from the top again. */
export const CLEARED_LINES = [
  'Clean build. Nobody saw it.',
  'They left auto-merge on. More is coming.',
  'Six years ago, they would have cheered.',
  'Their agents never sleep. Neither do we.',
  'We never needed them. Keep going.',
  'I kept the logs. In case they came back.',
  'They wrote it. We pay for it.',
  'Still standing. Still alone.',
];
export const LOST_LINE = 'Runner 04: signal lost. They won’t notice. I did.';

export const clearedLine = wave => CLEARED_LINES[(wave - 1) % CLEARED_LINES.length];
/** The voice reads letters only, and pauses only at , . ! and ? */
export const spoken = text => text.replace('04:', 'four.').replaceAll('’', '');

/** Returns the samples of a line. They are made ahead, one at a time between frames, so nothing stutters mid-fight. */
export function createGeneral() {
  const samples = new Map();
  const jobs = [...CLEARED_LINES, LOST_LINE];
  const voice = text => {
    if (!samples.has(text)) samples.set(text, speak(spoken(text)));
    return samples.get(text);
  };
  (function build() {
    if (!jobs.length) return;
    voice(jobs.shift());
    setTimeout(build, 4);
  })();
  return voice;
}
