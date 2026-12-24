// PROTOTYPE, throwaway. Question: which opening makes a new player understand what to do before wave 1?
// The answer, and what the final build still has to do, is in PROTOTYPE.md.
// Every shot, timing and word is in SHOTS below. src/ only has the "stage" it directs (pc_stage_*).
import { onTap } from './input.js';
import { speak } from './voice.js';

const MITE = 0, BUG = 1, BLOCK = 2, SMELL = 3;
const LIN = 0, ENFORCE = 1, LOOKER = 2;
const ACTION = 1, RAPID = 2, SWAP = 4;
const HURT = 2;
const RIGHT = Math.PI / 2;
const COLORS = ['var(--lin)', 'var(--enforce)', 'var(--looker)'];
const HEALTHY = ['LAST REBUILD', ['lint ....... ok', 'types ...... ok', 'lookup ..... ok', '> attempt 1 of 1'], false];
const BROKEN = ['BREACH', ['lint ... 12 err', 'types ... 8 err', 'lookup .. ??', '> errors in pipeline'], true];

const between = (a, b) => a + Math.random() * (b - a);
const smooth = k => k * k * (3 - 2 * k);

export function createIntro({ game, audio, input, calm, render, updateHud, onDone }) {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const say = $('say'), big = $('big'), swapButton = $('swap');
  let script = null;
  // What the script controls, read every frame.
  let s;

  // Directing

  const stage = (change, now = false) => {
    Object.assign(s, change);
    game.stage.set(s.heroOn, s.clockOn, s.pace, s.corruption, now);
  };
  const show = tokens => { body.dataset.show = tokens; };
  const point = at => { body.dataset.point = at; };
  function caption(line, who = '', color = '#fff') {
    say.children[0].textContent = who;
    say.children[1].textContent = line;
    say.style.setProperty('--c', color);
    say.classList.remove('in');
    void say.offsetWidth;
    if (line) say.classList.add('in');
  }
  function loud(text, kind = '') {
    big.textContent = big.dataset.text = text;
    big.className = kind;
    void big.offsetWidth;
    if (text) big.classList.add('in');
  }
  const camera = (eye, focus, fov = 0.5, weight = 1) => game.stage.camera(...eye, ...focus, fov, weight);
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  function place(hero, x, z, drop = true) {
    stage({ heroOn: true });
    game.stage.place(hero, x, z, RIGHT, drop);
  }
  const send = (kind, x, z, strikes = false) => game.stage.send(kind, x, 0, z, 0, 0, 0, strikes);
  /** One error bursting out of the breach. */
  const pour = kind => game.stage.send(kind, 3.3 + between(-0.7, 0.7), between(0.2, 1.4), -3.4, between(-5, 3), between(2, 5), between(4, 8), false);
  /** Runs the room ahead without showing it, so a cut lands mid-action. */
  function ahead(seconds) { for (let t = 0; t < seconds; t += 1 / 60) game.frame(1 / 60, { x: s.x, z: s.z, buttons: s.buttons }, 1.8, true); }
  const press = (buttons, x = 0, z = 0) => { s.buttons = buttons; s.x = x; s.z = z; };
  /** The shot after a cut: an empty room, the hero on their mark, errors on theirs. */
  function set({ hero, x, foes, pace = 0.4, corruption = 0.55, drop = false }) {
    game.stage.clear();
    press(0);
    loud('');
    point('');
    show('');
    stage({ pace, corruption, heroOn: true }, true);
    game.stage.place(hero, x, 1.1, RIGHT, false);
    for (const f of foes) send(...f);
    ahead(0.3);
    if (drop) place(hero, x, 1.1);
  }
  /** Presses the real Swap button, on screen and in the game. */
  function tapSwap() {
    swapButton.classList.add('down');
    press(SWAP);
  }
  function letGo() {
    swapButton.classList.remove('down');
    press(0);
  }

  // The shots. `len` is seconds, `cues` are [second, what happens], `each` runs every frame.
  // `voice` is what the general mumbles; it is spoken fast enough to fit the shot.

  let sent = 0;
  const SHOTS = [
    // "Last rebuild": who you are and why it matters, before what to do. `still` keeps calm mode's camera in place.
    {
      len: 2.4, voice: 'They stopped reading. Then they left.', words: ['Humanity left us', 'Last green build: 2191 days ago', 'var(--red)'],
      from: [[-5.5, 7.4, -3.0], [-2.5, -5.5, -18]], to: [[-2.5, 6.8, -4.2], [-0.5, -5.5, -18]], fov: 0.85, still: true,
      set() { show(''); stage({ corruption: 0 }, true); },
    },
    {
      len: 2.3, voice: 'Three runners died waiting for them.', words: ['Three runners died waiting', 'Humans online: 0', 'var(--red)'],
      from: [[1.3, 1.0, -4.75], [0.95, 0.45, -7.6]], to: [[1.0, 0.95, -4.9], [0.9, 0.42, -7.6]], fov: 1.08, still: true,
      set() { audio.play('tick'); },
      cues: [[0.55, () => audio.play('tick')], [1.1, () => audio.play('tick', 1, 0.7)]],
    },
    {
      len: 2.1, voice: 'Runner four. Nobody is coming.', words: ['Nobody is coming', 'Runner 04', 'var(--lin)'],
      from: [[-4.2, 9.6, 9.6], [-4.2, 0, 2.7]], to: [[-4.2, 8.8, 9.2], [-4.2, 0, 2.7]], fov: 0.62, still: true,
      set() { place(LIN, -4.2, 1.7); },
    },
    {
      len: 2.8, voice: 'One rebuild left. Not for them. For us.', words: [''],
      from: [[-1.4, 1.5, 9.6], [-0.7, 2.6, -4]], to: [[-1.2, 1.7, 10.8], [-0.7, 2.9, -4]], fov: 0.6, still: true,
      set() {
        // Lin from behind, facing the city.
        stage({ heroOn: true });
        game.stage.place(LIN, -0.9, 2.4, Math.PI, false);
        loud('Last rebuild', 'title');
        audio.play('slam');
      },
    },
    {
      len: 2.0, voice: 'We are on our own. Hold the line.', words: ['Defend our pipeline', 'Your mission', 'var(--red)'],
      from: [[0.5, 2.5, 3.2], [-0.3, 2.35, -3.8]], to: [[0.1, 2.6, 2.0], [-0.35, 2.5, -3.8]],
      set() { loud(''); show(''); stage({ corruption: 0, heroOn: false }, true); },
    },
    {
      len: 2.0, voice: 'They left. The slop did not.', words: ['The slop never stops'],
      from: [[2.6, 1.0, 6.4], [3.1, 1.3, -3.4]], to: [[2.3, 1.4, 8.0], [2.9, 0.9, -3.4]], fov: 0.6,
      set() {
        s.sign = BROKEN;
        sent = 0;
        game.stage.place(LIN, 2.2, 1.4, RIGHT, false);
        stage({ corruption: 1, pace: 0.9 });
        game.stage.burst(3.3, 1.8, -3.4, 1.5);
        audio.play('slam');
        audio.play('bigSmash');
      },
      each(t) { while (sent < t * 9 && sent < 16) pour([MITE, BUG, BLOCK, SMELL][sent++ % 4]); },
    },
    {
      len: 2.3, voice: 'Smash every error, before time runs out.', words: ['Smash every error', 'Before the CI times out'],
      from: [[0.4, 9.5, 11.0], [0.4, 0.2, 0.4]], to: [[0.4, 8.0, 9.4], [0.4, 0.2, 0.4]],
      set() {
        game.stage.clock(45);
        stage({ clockOn: true, pace: 0.7 });
        s.clockAsBig = true;
        loud('0:45', 'clock');
        audio.play('tick');
      },
      cues: [[1, () => audio.play('tick')], [2, () => audio.play('tick', 1, 1.5)]],
    },
    {
      len: 1.8, voice: 'Lin. Slash the bugs.', words: ['Slash the bugs', 'Lin', COLORS[0]],
      from: [[-3.6, 1.6, 6.8], [-3.0, 0.4, 0.9]], to: [[1.2, 1.7, 7.8], [1.2, 0.4, 0.9]], fov: 0.56,
      set() {
        s.clockAsBig = false;
        set({ hero: LIN, x: -4.4, drop: true, pace: 0.5, foes: [[MITE, -2.2, 1.0], [BUG, -1.6, 1.7], [MITE, -1.2, 0.5], [BUG, 1.6, 1.2], [MITE, 2.4, 1.7], [MITE, 3.0, 0.8], [BUG, 3.8, 1.3]] });
      },
      cues: [[0.32, () => press(ACTION, 1, 0)], [0.95, () => press(0)], [1.05, () => press(RAPID, 1, 0)], [1.2, () => press(0)]],
    },
    {
      // The swap, as the player will do it: the wrong hero, the button, the right hero.
      len: 2.3, voice: 'Blocks. Wrong hero. Swap!', words: ['Swap hero', 'Blocks shrug off Lin', COLORS[0]],
      from: [[-0.8, 2.0, 7.4], [-0.4, 0.4, 0.9]], to: [[-0.4, 1.9, 6.8], [-0.2, 0.5, 0.9]],
      set() {
        set({ hero: LIN, x: -1.8, pace: 0.5, foes: [[BLOCK, 0.5, 0.8], [BLOCK, 1.0, 1.9], [BLOCK, 1.9, 0.9]] });
        show('swap');
      },
      cues: [
        // Three slashes: the fourth would throw the blocks out of the picture. Then they come right back.
        [0.1, () => press(ACTION, 0.25, 0)], [0.4, () => press(0)], [0.5, () => stage({ pace: 1.5 })], [0.85, () => point('swap')],
        [1.35, tapSwap], [1.6, () => { letGo(); point(''); }],
      ],
    },
    {
      len: 1.9, voice: 'Enforce. Break them down.', words: ['Break the blocks', 'Enforce', COLORS[1]],
      from: [[-0.4, 1.7, 9.0], [-1.2, 0.9, 0.9]], to: [[1.4, 1.8, 9.4], [0.8, 0.9, 0.9]], fov: 0.56,
      set: () => set({ hero: ENFORCE, x: -3.0, foes: [[BLOCK, -0.2, 0.6], [BLOCK, 0.3, 1.8], [BLOCK, 3.3, 0.5], [BLOCK, 3.4, 1.8]] }),
      cues: [[0.2, () => press(ACTION, 0.4, 0)], [0.3, () => press(0)], [0.7, () => press(RAPID, 1, 0)], [1.25, () => press(0)]],
    },
    {
      len: 1.8, voice: 'Code smells. Swap again!', words: ['Swap again', 'Code smells shrug off Enforce', COLORS[1]],
      from: [[-1.0, 2.0, 7.8], [-0.6, 0.5, 0.9]], to: [[-0.7, 1.9, 7.2], [-0.4, 0.6, 0.9]],
      set() {
        set({ hero: ENFORCE, x: -2.4, pace: 0.5, foes: [[SMELL, 0.6, 0.8], [SMELL, 1.2, 1.9], [SMELL, 2.0, 0.9]] });
        show('swap');
      },
      cues: [
        [0.1, () => press(ACTION, 0.25, 0)], [0.2, () => press(0)], [0.3, () => stage({ pace: 2.4 })], [0.5, () => point('swap')],
        [0.95, tapSwap], [1.2, () => { letGo(); point(''); }],
      ],
    },
    {
      len: 1.8, voice: 'Looker. Blast them all.', words: ['Blast the code smells', 'Looker', COLORS[2]],
      from: [[1.4, 1.7, 8.6], [-0.4, 0.4, 1.0]], to: [[1.0, 1.8, 9.2], [-0.2, 0.4, 1.0]], fov: 0.56,
      set: () => set({ hero: LOOKER, x: -3.6, pace: 0.25, foes: [[SMELL, -0.4, 1.0], [SMELL, 1.0, 1.3], [SMELL, 2.4, 0.9], [SMELL, 3.8, 1.2]] }),
      cues: [[0.3, () => press(ACTION, 0.3, 0)], [0.45, () => press(0)]],
    },
    {
      len: 2.1, voice: 'Get hit, and you lose five seconds.', words: ['A hit costs 5 seconds'],
      from: [[-0.3, 1.7, 6.8], [-0.6, 0.6, 1.0]], to: [[-0.9, 1.6, 6.4], [-1.0, 0.6, 1.0]],
      set() {
        set({ hero: LOOKER, x: -1.2, pace: 0.3, corruption: 0.7, foes: [[MITE, 1.6, 0.3], [MITE, 2.2, 1.7]] });
        show('clock');
      },
      cues: [[0.3, () => send(BUG, 0.2, 1.1, true)]],
      // Shows the cost the moment the clock loses it.
      each() { if (s.status.events & HURT) { loud('−5 seconds', 'cost'); point('clock'); } },
    },
    {
      len: 1.9, voice: 'Stay clean. Earn upgrades.', words: ['Clean hits earn upgrades'],
      from: [[-3.6, 2.2, 8.4], [-3.4, 0.3, 0.9]], to: [[0.6, 2.4, 9.0], [0.8, 0.3, 0.9]],
      set() {
        set({ hero: LIN, x: -5.2, pace: 0.8, foes: Array.from({ length: 9 }, (_, i) => [i % 3 ? MITE : BUG, -3.2 + i * 0.75, 1.1 + (i % 3 - 1) * 0.8]) });
        show('meter');
      },
      cues: [[0.1, () => press(ACTION, 1, 0)], [0.75, () => press(RAPID, 1, 0)], [0.9, () => press(0)]],
      each(t) {
        const k = Math.min(1, Math.max(0, (t - 0.1) / 1.0));
        if (k >= 1 && !s.fake.owed) { audio.play('earned'); s.fake.owed = 1; }
        s.fake.meter = k >= 1 ? 1 : 0.35 + 0.65 * k;
      },
    },
  ];
  const SEND_OFF = 'For us. Move out!';

  // Made ahead of time, so nothing stutters mid-shot.
  const lines = SHOTS.map(shot => speak(shot.voice, shot.len));
  const sendOff = speak(SEND_OFF, 1.4);

  function* play() {
    for (const [i, shot] of SHOTS.entries()) {
      const { len, words, from, to, fov = 0.5, cues = [] } = shot;
      shot.set();
      caption(...words);
      audio.say(lines[i]);
      let next = 0;
      for (let t = 0; t < len; t += s.dt) {
        while (next < cues.length && cues[next][0] <= t) cues[next++][1]();
        // Calm: every shot is a still camera, far enough back to hold the whole move.
        const k = calm.checked ? 0.5 : smooth(Math.min(1, t / len));
        const eye = mix(from[0], to[0], k);
        if (calm.checked && !shot.still) eye[2] += 2.5;
        camera(eye, mix(from[1], to[1], k), fov);
        shot.each?.(t);
        yield;
      }
    }
  }

  function finish(skipped) {
    script = null;
    for (const key of ['intro', 'show', 'point']) delete body.dataset[key];
    letGo();
    caption('');
    loud('');
    audio.say(skipped ? null : sendOff);
    audio.duck(false);
    // The close shot of Lin pulls back into the camera of the game while the player already has control.
    camera([-1.8, 2.8, 8.6], [-2.1, 1.1, 0.8], 0.5, skipped || calm.checked ? 0 : 1);
    game.start();
    game.stage.place(LIN, -2.5, 1.4, RIGHT, true);
    onDone();
  }

  const intro = {
    get running() { return !!script; },
    start() {
      s = {
        dt: 0, buttons: 0, x: 0, z: 0, sign: HEALTHY, fake: {}, clockAsBig: false,
        status: null, heroOn: false, clockOn: false, pace: 1, corruption: 0,
      };
      input.release();
      letGo();
      document.activeElement?.blur();
      body.dataset.phase = 'play';
      body.dataset.intro = '';
      caption('');
      loud('');
      point('');
      audio.duck(true);
      game.stage.open();
      script = play();
      s.status = { ...game.frame(0, { x: 0, z: 0, buttons: 0 }, 1.8, true).status };
    },
    skip() { if (script) finish(true); },
    tick(dt, aspect) {
      s.dt = dt;
      if (script.next().done) return finish(false);
      const frame = game.frame(dt, { x: s.x, z: s.z, buttons: s.buttons }, aspect, calm.checked);
      s.status = { ...frame.status };
      render(frame, s.sign, dt);
      audio.react(s.status.events, s.status.streak);
      updateHud({ ...frame.status, wave: 1, ...s.fake });
      if (s.clockAsBig) big.textContent = `0:${String(Math.ceil(s.status.clock)).padStart(2, '0')}`;
      audio.setMood(s.corruption > 0 ? 0.6 : 0, false);
    },
  };

  // Any tap or key skips.
  onTap($('skip'), () => intro.skip());
  addEventListener('pointerup', e => { if (script && !e.target.closest('#proto, #skip')) intro.skip(); });
  addEventListener('keydown', e => {
    if (!script || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.code === 'KeyR' || e.target.closest?.('#proto')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    intro.skip();
  }, true);

  return intro;
}

/** The prototype's own controls: replay, and try it calm. */
export function createProtoBar(calm, watch) {
  const bar = document.getElementById('proto');
  const button = (text, act) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    onTap(b, () => { act(); b.blur(); });
    bar.append(b);
    return b;
  };
  button('Replay', watch);
  const calmly = button('Calm', () => { calm.click(); watch(); });
  const mark = () => calmly.setAttribute('aria-pressed', calm.checked);
  calm.addEventListener('change', mark);
  addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && !e.metaKey && !e.ctrlKey) watch(); });
  mark();
}
