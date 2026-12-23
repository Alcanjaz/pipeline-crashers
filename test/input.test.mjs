import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stopTapZoom } from '../web/input.js';

/** Lifts a finger at `at` ms and says whether the browser was told not to act on it. */
function page() {
  const target = new EventTarget();
  stopTapZoom(target);
  return (at, { onSetting = false, cancelable = true } = {}) => {
    const e = new Event('touchend', { cancelable });
    Object.defineProperty(e, 'timeStamp', { value: at });
    Object.defineProperty(e, 'target', { value: { closest: s => (onSetting && s === 'label' ? {} : null) } });
    target.dispatchEvent(e);
    return e.defaultPrevented;
  };
}

test('every quick tap after the first is kept from zooming the page', () => {
  const lift = page();
  assert.deepEqual([1000, 1120, 1240, 1500].map(at => lift(at)), [false, true, true, true]);
});

test('slow taps are left alone', () => {
  const lift = page();
  assert.deepEqual([1000, 1600, 2300].map(at => lift(at)), [false, false, false]);
});

test('a setting can be switched on and off quickly', () => {
  const lift = page();
  assert.equal(lift(1000, { onSetting: true }), false);
  assert.equal(lift(1100, { onSetting: true }), false);
});
