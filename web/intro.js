// The intro: the last runner, alone on the roof, until two more show up. Filmed live in the game and cut to
// "Last Runner" (music/score/last_runner.blood): every shot starts on a bar or half a bar of it.
// Why it is like this is in PROTOTYPE.md. Every shot and word is in SHOTS below; src/ only has the stage it directs.
import { onTap } from './input.js';
import { speak } from './voice.js';
import { neon } from './neon.js';

const LIN = 0, ENFORCE = 1, LOOKER = 2;
const MITE = 0, BUG = 1, BLOCK = 2, SMELL = 3;
const ACTION = 1, RAPID = 2;
const COLORS = ['var(--lin)', 'var(--enforce)', 'var(--looker)'];
const BONE = '#ff9a5c';
/** One bar of 4 beats at 140 a minute. */
const BAR = 240 / 140;
/** The drums come in at bar 4 and the horns at bar 8. The blast of brass at bar 16 lights the sign. */
const DRUMS = 4, HORNS = 8, BLAST = 16, END = 17;
/** Towards the sign: everyone fights that way. */
const WEST = -Math.PI / 2;
// The breaches, as in src/map.blood: where they are and which way they throw.
const GATES = [[-9, -17.3, 0, 1], [-22.3, -4, 1, 0], [-12, 17.3, 0, -1], [9, -17.3, 0, 1], [22.3, -4, -1, 0], [12, 17.3, 0, -1]];
const IDLE = { x: 0, z: 0, buttons: 0 };

const between = (a, b) => a + Math.random() * (b - a);
const smooth = k => k * k * (3 - 2 * k);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const wideView = (across, aspect) => 2 * Math.atan(Math.tan(across / 2) / aspect);

export function createIntro({ game, audio, input, calm, draw, onDone }) {
  const $ = id => document.getElementById(id);
  const body = document.body, say = $('say');
  let script = null, s;

  // Directing

  function words(text, kind = '', color = BONE) {
    say.className = kind;
    neon(say, text || ' ', color);
    void say.offsetWidth;
    if (text) say.classList.add('in');
  }
  const mood = (pace, corruption, open = 0, fierce = false) => game.stage.mood(pace, fierce, corruption, open);
  const black = on => { body.toggleAttribute('data-black', on); };
  /** Presses buttons, with the stick held towards a place on the map whatever the camera does. */
  const act = (buttons, x = 0, z = 0) => { s.press = { buttons, x, z }; };
  function aim(eye, focus, fov) {
    s.turn = Math.atan2(eye[0] - focus[0], eye[2] - focus[2]);
    game.shot(eye, focus, fov);
  }
  function stick() {
    const { buttons, x, z } = s.press, sin = Math.sin(s.turn), cos = Math.cos(s.turn);
    return { buttons, x: x * cos - z * sin, z: z * cos + x * sin };
  }
  function pour(gate, kind) {
    const [x, z, ux, uz] = GATES[gate], side = between(-0.9, 0.9), out = between(6, 11);
    game.stage.send(kind, [x + uz * side, between(0.2, 1.4), z + ux * side], [ux * out + uz * side * 3, between(2, 6), uz * out + ux * side * 3]);
  }
  /** Errors standing about, already awake. */
  function crowd(count, kinds, x0, x1, z0, z1) {
    for (let i = 0; i < count; i++) game.stage.send(kinds[i % kinds.length], [x0 + (x1 - x0) * ((i * 0.618) % 1), 0, z0 + (z1 - z0) * ((i * 0.382 + 0.2) % 1)], [0, 0, 0]);
  }
  function ring(count, kinds, x, z, near, far) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, r = near + (far - near) * (i / count);
      game.stage.send(kinds[i % kinds.length], [x + Math.sin(a) * r, 0, z + Math.cos(a) * r], [0, 0, 0]);
    }
  }
  /** Plays the scene on without showing it, so a cut lands in the middle of the action. */
  function ahead(seconds) { for (let t = 0; t < seconds; t += 1 / 60) s.at = game.frame(1 / 60, stick(), 1.8, true).status; }
  /** The shot after a cut: an empty roof with a hero on their mark. */
  function scene(hero, x, z, { pace = 1, corruption = 0.3, open = 0, fierce = false, facing = WEST } = {}) {
    game.stage.clear();
    act(0);
    mood(pace, corruption, open, fierce);
    game.place(hero, x, z, facing, false);
  }

  // The shots. `at` is the bar it starts on, `from` and `to` are [camera, what it looks at], `cues` are [bar, what happens]
  // `wide` is how much fits across any screen, `fov` the least that fits from top to bottom,
  // and `each` runs every frame with the seconds since the cut. `speed` slows the picture, never the music.

  const SHOTS = [
    {
      at: 0, fov: 0.75, ease: k => k,
      from: [[26, 24, -58], [0, 2, -8]], to: [[11, 12, -33], [0, 1, 2]],
      set() { game.sign(-1); scene(LIN, 0, 7, { corruption: 0.1 }); },
      cues: [[0.3, () => line('They stopped reading.')], [1.15, () => line('Then they left.')]],
    },
    // The three lost runners, one in each corner.
    ...[[-22.1, -17.1], [22.1, -17.1], [22.1, 17.1]].map(([x, z], i) => {
      const d = Math.hypot(x, z), ux = -x / d, uz = -z / d, near = k => [x + ux * k + uz * (i - 1) * 0.9, 0.75, z + uz * k - ux * (i - 1) * 0.9];
      return {
        at: 2 + i * 0.5, fov: 0.62, close: true, ease: k => k,
        from: [near(3.9), [x, 0.62, z]], to: [near(3.5), [x, 0.66, z]],
        set() { audio.play('tick', 1, 1 - i * 0.15); if (!i) line('Three runners died waiting.'); },
      };
    }),
    {
      at: 3.5, fov: 0.6, from: [[-12, 1.6, -2], [-9, 1.6, -2]],
      set() { scene(LIN, -9, -2, { corruption: 0.2 }); black(true); line('One is left.'); },
    },
    {
      at: DRUMS, fov: 0.5, close: true,
      from: [[-13.0, 1.5, -1.3], [-9, 1.95, -2.1]], to: [[-12.2, 1.75, -1.65], [-9, 2.05, -2.05]],
      set() { black(false); name('Runner 04', LIN); audio.play('slam'); voice('Runner four. Get up.'); },
    },
    {
      at: 5, wide: 1.2,
      from: [[-7.4, 2.6, 2.6], [-20, 1.7, -4.2]], to: [[-9.4, 1.9, 1.7], [-20, 1.5, -4.2]],
      set() { scene(LIN, -12, -4.6, { pace: 1.6, corruption: 0.7, open: 0b111 }); audio.play('alert'); s.sent = 0; line('The slop never stops.'); },
      cues: [[5.25, () => audio.play('bigSmash')]],
      each(t) { while (t > 0.35 && s.sent < (t - 0.35) * 30 && s.sent < 34) pour(1, [MITE, BUG, BLOCK, SMELL, MITE][s.sent++ % 5]); },
    },
    {
      // In front of them as they come.
      at: 6, fov: 0.85, close: true, ease: k => k,
      from: [[-9.5, 0.55, -1.2], [-16, 0.95, -2.2]], to: [[-6.5, 0.75, -1.6], [-16, 0.9, -2.2]],
      set() { scene(LIN, -1.8, -6, { pace: 2.1, corruption: 0.7, open: 0b10 }); crowd(34, [MITE, BUG, BLOCK, MITE, SMELL], -20, -11.5, -6, 2); ahead(0.35); },
    },
    {
      at: 7, fov: 0.75, close: true,
      from: [[-4.6, 1.7, -0.6], [-12, 1.3, -2.6]], to: [[-5.3, 1.3, -1.0], [-12, 1.5, -2.5]],
      set() { scene(LIN, -8, -2, { pace: 0.9, corruption: 0.55, open: 0b10 }); crowd(30, [BUG, MITE, MITE, BLOCK, SMELL], -20, -13, -6, 2); line('Hold the line.'); },
      cues: [[7.7, () => act(RAPID, -1, 0)], [7.85, () => act(0)]],
    },
    {
      at: HORNS, fov: 0.8, close: true, ease: k => k, follow: 0.16,
      from: [[-8.6, 1.0, 2.9], [-9.3, 1.15, -2]], to: [[-10.4, 0.9, 2.6], [-9.4, 1.15, -2]],
      set() {
        scene(LIN, -8.6, -2, { pace: 1.1, corruption: 0.35 });
        crowd(20, [MITE, BUG, MITE], -16, -10.4, -3.1, -0.9);
        ahead(0.1);
        act(ACTION, -1, 0);
        name('Lin', LIN);
      },
    },
    {
      at: 9, fov: 0.8, close: true, ease: k => k, follow: 0.12,
      from: [[-10.6, 2.3, 1.6], [-7.0, 1.0, -2.1]], to: [[-11.2, 1.9, 0.9], [-7.0, 1.1, -2.1]],
      set() {
        scene(LIN, -6.4, -2, { pace: 1.3, corruption: 0.4 });
        crowd(26, [MITE, BUG, BUG, MITE], -13, -8, -5, 0);
        ahead(0.05);
        act(RAPID, -1, 0);
      },
      cues: [[9.12, () => act(ACTION, -1, 0)], [9.5, () => act(ACTION, -0.3, 1)], [9.75, () => act(ACTION, 0.6, -1)]],
    },
    {
      // Buried.
      at: 10, wide: 1.0,
      from: [[-10, 10.5, 2.4], [-10, 0, -2.2]], to: [[-10, 6.2, 0.4], [-10, 0.4, -2.1]],
      set() {
        scene(LIN, -10, -2, { pace: 2.3, corruption: 0.8, open: 0b111, fierce: true });
        ring(36, [BUG, MITE, BLOCK, BUG, SMELL], -10, -2, 2.6, 7.5);
        ahead(0.35);
        line('Nobody is coming.');
      },
      cues: [[10.1, () => act(ACTION, 1, 0)], [10.3, () => act(0)], [10.5, () => act(ACTION, -1, 1)], [10.6, () => act(0)]],
    },
    {
      // The jump starts before the cut, so the landing is right after it.
      at: 11, fov: 0.8, close: true,
      from: [[-8.6, 1.5, 3.4], [-9.8, 1.5, -2.2]], to: [[-9.4, 1.7, 4.0], [-9.8, 1.4, -2.2]],
      set() {
        scene(ENFORCE, -5.6, -2.2, { pace: 1.2, corruption: 0.5 });
        game.stage.join(LIN, -12.2, -3.4, WEST + 2.4);
        ring(28, [BUG, MITE, MITE], -10, -2.6, 0.8, 3.4);
        act(RAPID, -1, 0);
        ahead(0.62);
        act(0);
        name('Enforce', ENFORCE);
      },
      speed: t => (t > 0.16 && t < 0.75 ? 0.3 : 1),
    },
    {
      at: 12, fov: 0.72, close: true, ease: k => k,
      from: [[-15.6, 0.85, 0.5], [-9.6, 1.5, -2.3]], to: [[-15.0, 1.05, 1.0], [-9.6, 1.5, -2.3]],
      set() {
        scene(ENFORCE, -8.6, -2.2, { pace: 1.1, corruption: 0.45 });
        game.stage.join(LIN, -7, -4.6, WEST);
        crowd(22, [BLOCK, BUG, BLOCK, MITE], -14.2, -10.6, -4.6, 0.2);
        ahead(0.1);
      },
      cues: [[12.02, () => act(ACTION, -1, 0)], [12.1, () => act(0)], [12.5, () => act(ACTION, -1, 0.15)], [12.6, () => act(0)]],
    },
    {
      // From the side, so the ray crosses the whole picture.
      at: 13, wide: 1.25, close: true, ease: k => k,
      from: [[-7.4, 2.5, 3.6], [-7.8, 1.2, -2.2]], to: [[-10.2, 2.0, 4.0], [-9.4, 1.2, -2.2]],
      set() {
        scene(LOOKER, -5, -2.2, { pace: 0.35, corruption: 0.45 });
        game.stage.join(LIN, -6.9, -5.4, WEST);
        game.stage.join(ENFORCE, -3.9, -5.0, WEST);
        crowd(30, [BUG, SMELL, MITE, BUG, MITE], -16, -8.6, -2.9, -1.5);
        ahead(0.25);
        act(ACTION, -1, 0);
        name('Looker', LOOKER);
      },
      // The stick stays towards the sign: at rest, the ray turns to the nearest error.
      cues: [[13.15, () => act(0, -1, 0)]],
      speed: t => (t > 0.42 && t < 1.1 ? 0.5 : 1),
    },
    {
      at: 14, wide: 1.25, close: true, ease: k => k,
      from: [[-14.2, 0.7, -2.9], [-8.4, 1.75, -2.1]], to: [[-13.0, 0.9, -1.5], [-8.4, 1.75, -2.1]],
      set() {
        scene(LIN, -9.4, -2.1, { corruption: 0.05 });
        game.stage.join(ENFORCE, -8.2, -4.9, WEST);
        game.stage.join(LOOKER, -8.2, 0.7, WEST);
        line('Not for them.');
      },
      cues: [[15, () => line('For us.')]],
    },
    {
      at: BLAST, wide: 1.16, fov: 0.78, ease: k => 1 - (1 - k) ** 3,
      from: [[-5.2, 1.3, -1.2], [-23, 5.0, -0.9]], to: [[-3.2, 1.3, -0.6], [-23, 5.1, -0.4]],
      set() {
        scene(LIN, -16.2, -2.4, { corruption: 0.25 });
        game.stage.join(ENFORCE, -15.4, -5.9, WEST);
        game.stage.join(LOOKER, -15.4, 0.3, WEST);
        words('');
        game.sign(1.15);
        audio.play('slam');
        audio.play('bigSmash');
      },
    },
  ];

  // Said a little slower than the cut, which is fine: a new line cuts off the last one. Made ahead of time, so nothing stutters.
  const samples = new Map();
  const LINES = ['They stopped reading.', 'Then they left.', 'Three runners died waiting.', 'One is left.', 'Runner four. Get up.', 'The slop never stops.', 'Hold the line.', 'Nobody is coming.', 'Not for them.', 'For us.', 'Move out!'];
  const prepare = text => { if (!samples.has(text)) samples.set(text, speak(text)); return samples.get(text); };
  const voice = text => audio.say(prepare(text));
  const line = text => { words(text, 'line'); voice(text); };
  const name = (text, hero) => words(text, 'name', COLORS[hero]);

  function* play(aspect) {
    for (const [i, shot] of SHOTS.entries()) {
      const { at, from, to = from, fov, wide, cues = [], ease = smooth } = shot, until = SHOTS[i + 1]?.at ?? END;
      s.speed = 1;
      // `follow` keeps up with the hero, who started on their mark.
      const look = k => {
        const { dx, dz } = s.mark;
        const moved = p => [p[0] + dx, p[1], p[2] + dz];
        aim(moved(mix(from[0], to[0], k)), moved(mix(from[1], to[1], k)), Math.max(fov ?? 0, wide ? wideView(wide, aspect()) : 0));
      };
      s.mark = { dx: 0, dz: 0 };
      // Aimed before the scene is set, so heroes already know which way the camera looks.
      look(0);
      shot.set();
      s.close = !!shot.close;
      let next = 0, hero = null;
      for (; s.time < until * BAR; ) {
        const t = s.time - at * BAR;
        while (next < cues.length && cues[next][0] * BAR <= s.time) cues[next++][1]();
        // Calm: every shot is a still camera.
        look(calm.checked ? 0.5 : ease(Math.min(1, Math.max(0, t / ((until - at) * BAR)))));
        shot.each?.(t);
        if (shot.follow) {
          hero ??= { x: s.at.x, z: s.at.z };
          s.mark.dx += (s.at.x - hero.x - s.mark.dx) * shot.follow;
          s.mark.dz += (s.at.z - hero.z - s.mark.dz) * shot.follow;
        }
        s.speed = calm.checked ? 1 : shot.speed?.(t) ?? 1;
        yield;
      }
    }
  }

  function finish(skipped) {
    script = null;
    black(false);
    words('');
    audio.say(skipped ? null : prepare('Move out!'));
    audio.endScore();
    game.sign(2);
    onDone();
  }

  const intro = {
    get running() { return !!script; },
    /** Gets the voice ready, one line at a time between frames. */
    prepare() { const next = LINES.find(l => !samples.has(l)); if (next) { prepare(next); setTimeout(intro.prepare, 30); } },
    start() {
      input.release();
      document.activeElement?.blur();
      body.dataset.phase = 'intro';
      s = { time: 0, waited: 0, started: false, speed: 1, turn: 0, close: false, sent: 0, press: IDLE, at: { x: 0, z: 0 } };
      black(true);
      words('');
      script = play(() => s.aspect);
    },
    skip() { if (script) finish(true); },
    tick(dt, aspect) {
      s.aspect = aspect;
      if (!s.started) {
        // In the dark until the music is there. Without it, the intro keeps its own time.
        s.waited += dt;
        if (!audio.startScore(DRUMS * BAR, HORNS * BAR) && s.waited < 2.5) return;
        s.started = true;
        black(false);
      }
      const now = Math.max(s.time, audio.scoreTime ?? s.time + dt), step = Math.min(0.05, now - s.time);
      s.time = now;
      if (script.next().done) return finish(false);
      const frame = game.frame(step * s.speed, stick(), aspect, calm.checked);
      s.at = frame.status;
      draw(frame, s.close);
    },
  };

  // Any tap or key skips.
  onTap($('skip'), () => intro.skip());
  addEventListener('pointerup', e => { if (script && s.started && !e.target.closest('#paused, #skip')) intro.skip(); });
  addEventListener('keydown', e => {
    if (!script || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('#paused')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    intro.skip();
  }, true);

  return intro;
}
