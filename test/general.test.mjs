import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLEARED_LINES, LOST_LINE, clearedLine, spoken } from '../web/general.js';
import { RATE } from '../web/sounds.js';
import { speak } from '../web/voice.js';

test('every cleared wave has a line, and they start over after the last one', () => {
  assert.equal(clearedLine(1), CLEARED_LINES[0]);
  assert.equal(clearedLine(CLEARED_LINES.length), CLEARED_LINES.at(-1));
  assert.equal(clearedLine(CLEARED_LINES.length + 1), CLEARED_LINES[0]);
});

test('every line can be spoken, and the ones between waves end before their words fade', () => {
  for (const [text, most] of [...CLEARED_LINES.map(t => [t, 3.4]), [LOST_LINE, 5]]) {
    assert.match(spoken(text), /^[a-z .,!?-]+$/i);
    const seconds = speak(spoken(text)).length / RATE;
    assert.ok(seconds > 1 && seconds < most, `${text} takes ${seconds.toFixed(1)} s`);
  }
});
