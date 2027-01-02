import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLessons } from '../web/lessons.js';

function wave(touch = false) {
  const seen = [], at = { x: 0, z: 0, hero: 0, events: 0 };
  let done = 0;
  const lessons = createLessons({ touch, show: (text, button) => seen.push(text ? [text, button] : null), onDone: () => done++ });
  return {
    at, seen, lessons, get done() { return done; }, get line() { return seen.at(-1) ?? null; },
    run(seconds, { speed = 0, buttons = 0 } = {}) {
      for (let t = 0; t < seconds; t += 1 / 60) { at.x += speed / 60; lessons.update(1 / 60, at, buttons); at.events = 0; }
    },
  };
}

test('each control is explained in turn, and its line goes away once the player does it', () => {
  const w = wave();
  w.run(2);
  assert.match(w.line[0], /WASD/);
  w.run(1, { speed: 5 });
  w.run(1);
  assert.deepEqual(w.line, ['J or Space to attack', 'action']);
  w.run(0.1, { buttons: 1 });
  assert.equal(w.line, null);
  w.run(1);
  assert.equal(w.line[1], 'rapid');
  w.run(0.1, { buttons: 2 });
  w.run(6);
  assert.equal(w.line[1], 'swap');
  w.at.hero = 1;
  w.run(0.1);
  assert.equal(w.line, null);
  w.run(5);
  assert.equal(w.done, 1);
});

test('a player who knows the controls reads nothing', () => {
  const w = wave();
  w.run(1, { speed: 5, buttons: 3 });
  w.at.hero = 1;
  w.run(3);
  assert.deepEqual(w.seen, []);
  assert.equal(w.done, 1);
});

test('the first hit says what it costs, once, then the lesson goes on', () => {
  const w = wave(true);
  w.run(2);
  w.at.events = 2;
  w.run(1);
  assert.match(w.line[0], /5 seconds/);
  w.at.events = 2;
  w.run(5);
  assert.match(w.line[0], /Drag/);
});
