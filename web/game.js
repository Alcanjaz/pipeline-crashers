// Loads the Blood game, feeds it input, and shows what it returns.
import { createRenderer } from './render.js';
import { createInput, onTap, stopTapZoom } from './input.js';
import { createAudio } from './audio.js';
import { createBars } from './bars.js';
import { createGeneral, clearedLine, LOST_LINE } from './general.js';
import { createEdges } from './edges.js';
import { createTitle } from './title.js';
import { neon } from './neon.js';
import { createIntro } from './intro.js';
import { createLessons } from './lessons.js';

const MAX_INSTANCES = 5000;
const INSTANCE_FLOATS = 16;
const MODELS = 41;
const CAMERA_FLOATS = 40;
const BAR_FLOATS = 1 + 24 * 6;
// The order of the numbers from `pc_status` in src/browser.blood.
const HUD = ['phase', 'clock', 'errors', 'streak', 'bestStreak', 'hero', 'charges', 'maxCharges', 'reload', 'rapid', 'hits', 'events', 'particles', 'wave', 'meter', 'owed', 'cooldown', 'damage', 'moreHits', 'smashed',
  'rampage', 'cap', 'rampageDamage', 'x', 'z'];
const MAX_NOTES = 8, NOTE_FLOATS = 5;
const PLAYING = 1, CLEARED = 2, TIMED_OUT = 3;
const HURT = 2, SLAM = 4;
const LOW_CLOCK = 10;
// By property number in src/sim.blood: its name, who breaks it, and what breaking it is called.
const PROPERTIES = [null,
  { name: 'Spaghetti', hero: 'Lin', color: 'var(--lin)', broken: 'Spaghetti cut' },
  { name: 'Any', hero: 'Enforce', color: 'var(--enforce)', broken: 'Any broken' },
  { name: 'Hallucination', hero: 'Looker', color: 'var(--looker)', broken: 'Hallucination exposed' },
];
const HEROES = [
  { name: 'Lin', color: 'var(--lin)', action: 'Slash', rapid: 'Dash', hits: 4 },
  { name: 'Enforce', color: 'var(--enforce)', action: 'Shoot', rapid: 'Jump', hits: 2 },
  { name: 'Looker', color: 'var(--looker)', action: 'Blast', rapid: 'Blink', hits: 1 },
];

const $ = id => document.getElementById(id);
const body = document.body;
const query = new URLSearchParams(location.search);

function fail(error) {
  $('problem').textContent = `The game could not start. ${error.message ?? error}`;
  $('problem').hidden = false;
  throw error;
}

async function loadGame() {
  const { instance } = await WebAssembly.instantiateStreaming(fetch('pipe.wasm'), {});
  const wasm = instance.exports;
  wasm.__wasm_call_ctors?.();
  const alloc = count => wasm.blood_alloc(count * 4, 16) >>> 0;
  // Blood's memory can grow and move, so views are made fresh each time they are needed.
  const floats = (at, count) => new Float32Array(wasm.memory.buffer, at, count);
  const ints = (at, count) => new Uint32Array(wasm.memory.buffer, at, count);

  const shelf = wasm.pc_models_open();
  const sizeCount = 3 + MODELS * 2;
  const sizeAt = alloc(sizeCount);
  if (wasm.pc_model_sizes(shelf, sizeAt, sizeCount) !== sizeCount) throw new Error('The model list does not match.');
  const sizes = ints(sizeAt, sizeCount).slice();
  const vertAt = alloc(sizes[1]), triAt = alloc(sizes[2]);
  if (!wasm.pc_model_data(shelf, vertAt, sizes[1], triAt, sizes[2])) throw new Error('The models did not load.');
  const models = {
    verts: floats(vertAt, sizes[1]).slice(),
    tris: ints(triAt, sizes[2]).slice(),
    firsts: Array.from({ length: MODELS }, (_, i) => sizes[3 + i * 2]),
    counts: Array.from({ length: MODELS }, (_, i) => sizes[4 + i * 2]),
  };
  wasm.blood_free?.(vertAt, sizes[1] * 4);
  wasm.blood_free?.(triAt, sizes[2] * 4);

  const app = wasm.pc_open(Number(query.get('seed')) || (Math.random() * 2 ** 31) >>> 0);
  const instanceFloats = MAX_INSTANCES * INSTANCE_FLOATS;
  const instanceAt = alloc(instanceFloats), rangeAt = alloc(MODELS * 2);
  const cameraAt = alloc(CAMERA_FLOATS), statusAt = alloc(HUD.length), barAt = alloc(BAR_FLOATS);
  const noteAt = alloc(MAX_NOTES * NOTE_FLOATS);
  const status = {};
  return {
    models,
    start: () => wasm.pc_start(app),
    pick: boost => !!wasm.pc_pick(app, boost),
    notes() {
      const count = wasm.pc_notes(app, noteAt, MAX_NOTES * NOTE_FLOATS);
      const v = floats(noteAt, count * NOTE_FLOATS);
      return Array.from({ length: count }, (_, i) => v.slice(i * NOTE_FLOATS, (i + 1) * NOTE_FLOATS));
    },
    /** Aims the camera from here until the next run. */
    shot: (eye, focus, fov) => wasm.pc_shot(app, ...eye, ...focus, fov),
    /** Switches the neon title on, as if lit for that many seconds. Below zero it is dark. */
    sign: seconds => wasm.pc_sign(app, seconds),
    // What the intro directs with.
    stage: {
      clear: () => wasm.pc_stage(app),
      mood: (pace, fierce, corruption, open) => wasm.pc_stage_mood(app, pace, fierce ? 1 : 0, corruption, open),
      join: (hero, x, z, aim) => wasm.pc_stage_join(app, hero, x, z, aim),
      send: (kind, at, throwing) => wasm.pc_stage_send(app, kind, ...at, ...throwing),
    },
    place: (hero, x, z, aim, drop) => wasm.pc_place(app, hero, x, z, aim, drop ? 1 : 0),
    nextWave: () => !!wasm.pc_next_wave(app),
    frame(dt, input, aspect, calm) {
      const count = wasm.pc_frame(app, dt, input.x, input.z, input.buttons, aspect, calm ? 1 : 0, instanceAt, instanceFloats, rangeAt, MODELS * 2, cameraAt, CAMERA_FLOATS);
      wasm.pc_status(app, statusAt, HUD.length);
      wasm.pc_bars(app, barAt, BAR_FLOATS);
      const values = floats(statusAt, HUD.length);
      HUD.forEach((name, i) => { status[name] = values[i]; });
      return { count, status, bars: floats(barAt, BAR_FLOATS), instances: floats(instanceAt, count * INSTANCE_FLOATS), ranges: ints(rangeAt, MODELS * 2), camera: floats(cameraAt, CAMERA_FLOATS) };
    },
  };
}

const formatClock = s => { const t = Math.ceil(Math.max(0, s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/** Changes the page only where a value is new. */
function createHud() {
  const last = {};
  const changed = (key, value) => last[key] !== value && (last[key] = value, true);
  return s => {
    if (changed('errors', s.errors)) {
      $('errors').textContent = s.errors;
      $('errors-note').textContent = s.errors === 1 ? 'error left' : 'errors left';
    }
    const clock = formatClock(s.clock);
    if (changed('clock', clock)) $('clock').textContent = clock;
    if (changed('late', s.clock < LOW_CLOCK)) $('clock').classList.toggle('late', s.clock < LOW_CLOCK);
    if (changed('wave', s.wave)) $('wave').textContent = `Slop wave ${s.wave}`;
    if (changed('streak', s.streak)) {
      const count = $('count');
      count.textContent = s.streak > 1 ? s.streak : '';
      count.classList.remove('bump');
      void count.offsetWidth;
      count.classList.add('bump');
    }
    // In a rampage the bar shows how strong it is instead of the next upgrade.
    const power = s.rampage ? s.rampageDamage : 0;
    if (changed('meter', s.meter)) $('meter').style.setProperty('--full', s.meter);
    if (changed('rampage', s.rampage)) body.classList.toggle('rampage', !!s.rampage);
    if (changed('strength', s.rampage ? s.meter : 0)) body.style.setProperty('--rage', s.rampage ? s.meter : 0);
    if (changed('note', `${s.owed} ${power.toFixed(1)} ${s.meter >= 1}`)) {
      $('streak').classList.toggle('owed', !s.rampage && s.owed > 0);
      $('meter-note').textContent = s.rampage ? `Slop rampage ×${power.toFixed(1)}${s.meter >= 1 ? ' max' : ''}` : s.owed ? `+${s.owed} ${s.owed === 1 ? 'upgrade' : 'upgrades'}` : 'Clean hits earn upgrades';
    }
    if (changed('hero', s.hero)) {
      const hero = HEROES[s.hero], next = HEROES[(s.hero + 1) % 3];
      body.style.setProperty('--hero', hero.color);
      body.style.setProperty('--next', next.color);
      $('action-name').textContent = hero.action;
      $('rapid-name').textContent = hero.rapid;
      $('swap-name').textContent = next.name;
      $('swap').setAttribute('aria-label', `Swap to ${next.name}`);
    }
    if (changed('pips', `${s.charges}/${s.maxCharges}`)) {
      $('pips').replaceChildren(...Array.from({ length: s.maxCharges }, (_, i) => {
        const pip = document.createElement('i');
        pip.classList.toggle('on', i < s.charges);
        return pip;
      }));
    }
    for (const [id, value] of [['action', s.reload], ['rapid', s.rapid]]) {
      const ready = Math.round(Math.min(1, value) * 60) / 60;
      if (changed(id, ready)) {
        $(id).style.setProperty('--ready', ready);
        $(id).classList.toggle('waiting', ready < 1);
      }
    }
  };
}

/** Lowers the picture's resolution when frames run long, and undoes it if that did not help. */
function createPacer(onChange) {
  const WINDOW = 45, SLOW = 1000 / 43, SMALLEST = 0.5;
  let scale = 1, before = 0, settled = false;
  let times = [];
  return {
    get scale() { return scale; },
    add(ms) {
      if (settled || times.push(ms) < WINDOW) return;
      // The middle frame, so one hiccup while loading does not count as a slow phone.
      const usual = times.sort((a, b) => a - b)[WINDOW >> 1];
      times = [];
      if (before && usual > before * 0.93) {
        // Fewer pixels changed nothing: something else sets the pace, such as a battery saver.
        scale = Math.min(1, scale / 0.82);
        settled = true;
        onChange();
        return;
      }
      before = 0;
      if (usual > SLOW && scale > SMALLEST) {
        before = usual;
        scale = Math.max(SMALLEST, scale * 0.82);
        onChange();
      }
    },
  };
}

const game = await loadGame().catch(fail);
const canvas = $('view');
let renderer;
try { renderer = createRenderer(canvas, game.models); } catch (e) { fail(e); }
canvas.addEventListener('webglcontextlost', e => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => { renderer = createRenderer(canvas, game.models); fit(); });

stopTapZoom(document);
for (const h of document.querySelectorAll('h2')) neon(h, h.textContent);
const input = createInput({ zone: $('stick-zone'), stick: $('stick'), action: $('action'), rapid: $('rapid'), swap: $('swap') });
const updateHud = createHud();
const pacer = createPacer(() => fit());
let aspect = 1;
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const k = Math.min(devicePixelRatio || 1, 2) * pacer.scale;
  aspect = w / h;
  renderer.resize(Math.round(w * k), Math.round(h * k));
}
new ResizeObserver(fit).observe(canvas);
fit();
const title = createTitle(game);
document.fonts.load('40px "Nova Square"').then(() => renderer.setTitle());

const audio = createAudio();
const bars = createBars();
const edges = createEdges();

/** A tick box that is remembered on this device. */
function setting(id, fallback, apply) {
  const box = $(id);
  let saved = null;
  try { saved = localStorage.getItem(id); } catch { /* private mode */ }
  box.checked = saved ? saved === '1' : fallback;
  apply?.(box.checked);
  box.addEventListener('change', () => {
    apply?.(box.checked);
    try { localStorage.setItem(id, box.checked ? '1' : '0'); } catch { /* private mode */ }
  });
  return box;
}
const calm = setting('calm', matchMedia('(prefers-reduced-motion: reduce)').matches);
setting('sound', true, on => audio.setSound(on));
setting('music', true, on => audio.setMusic(on));
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => audio.wake());

const sideways = matchMedia('(orientation: portrait) and (pointer: coarse)');
const touch = matchMedia('(pointer: coarse)');
let paused = false;
/** Seconds of play, not counting pauses. */
let time = 0;
/** When the current wave's result moves on, or 0 while fighting. */
let moveOnAt = 0;

function setPaused(on) {
  if (on === paused || (on && body.dataset.phase === 'menu')) return;
  paused = on;
  input.release();
  audio.rest(on);
  // The same switches serve the title screen and the pause screen.
  if (on) $('paused').append($('settings')); else $('menu').insertBefore($('settings'), $('keys'));
  $('paused').hidden = !on;
  if (on) $('continue').focus({ preventScroll: true });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { if (!paused) audio.rest(false); return; }
  setPaused(true);
  audio.rest(true);
});
sideways.addEventListener('change', () => { if (sideways.matches) setPaused(true); });
addEventListener('keydown', e => { if (e.code === 'Escape') setPaused(!paused); });
onTap($('pause'), () => setPaused(true));
onTap($('continue'), () => { setPaused(false); audio.wake(); });

function announce(text, color = '') {
  const banner = $('banner');
  neon(banner, text, color);
  banner.classList.remove('show');
  void banner.offsetWidth;
  banner.classList.add('show');
}

const general = createGeneral();
/** The general speaks, with his words at the bottom of the screen and on the card that comes next. */
function order(text) {
  const words = $('order');
  words.textContent = $('upgrade-order').textContent = $('end-order').textContent = `“${text}”`;
  words.classList.remove('show');
  void words.offsetWidth;
  words.classList.add('show');
  audio.say(general(text), true);
}

/** Words over an error: who has to break its property, or that it just broke. */
function showNotes(notes, camera) {
  for (const [x, y, z, property, broken] of notes) {
    const w = camera[3] * x + camera[7] * y + camera[11] * z + camera[15];
    if (w <= 0) continue;
    const px = (camera[0] * x + camera[4] * y + camera[8] * z + camera[12]) / w;
    const py = (camera[1] * x + camera[5] * y + camera[9] * z + camera[13]) / w;
    const p = PROPERTIES[property], note = document.createElement('div');
    note.className = broken ? 'note broken' : 'note';
    note.style.cssText = `left:${50 + px * 50}%;top:${50 - py * 50}%;color:${p.color}`;
    const top = document.createElement('b');
    top.textContent = broken ? p.broken : 'Blocked';
    note.append(top);
    if (!broken) note.append(`${p.name}: needs ${p.hero}`);
    note.addEventListener('animationend', () => note.remove());
    $('notes').append(note);
    while ($('notes').childElementCount > 10) $('notes').firstElementChild.remove();
  }
}

// The controls are taught in the first run on this device, and never again once each has been used.
let lessons = null;
try {
  if (localStorage.getItem('controls-learnt') !== '1') lessons = createLessons({
    touch: touch.matches,
    show(text = '', button = '') {
      $('lesson').textContent = text;
      for (const b of $('pad').children) b.classList.toggle('taught', b.id === button);
    },
    onDone() {
      lessons = null;
      localStorage.setItem('controls-learnt', '1');
    },
  });
} catch { /* private mode: no storage, so it would teach them on every visit */ }

let raging = false;
function fight(wave) {
  input.release();
  moveOnAt = 0;
  $('upgrade').hidden = true;
  body.dataset.phase = 'play';
  document.activeElement?.blur();
  announce(`Slop wave ${wave}`);
  audio.play('wave');
}

function play() {
  audio.wake();
  audio.say(null);
  game.start();
  fight(1);
  goFullScreen();
}
function goFullScreen() {
  if (touch.matches && document.documentElement.requestFullscreen) {
    // Works on Android. iPhones have no full screen for pages; there it plays inside Safari.
    document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  }
}

// The intro plays on this device's first run. It waits for a tap because browsers allow no sound before one.
let introSeen = false;
try { introSeen = localStorage.getItem('intro-2-seen') === '1'; } catch { /* private mode */ }
$('watch').hidden = !introSeen;
function watchIntro() {
  audio.wake();
  goFullScreen();
  intro.start();
}
onTap($('play'), () => { if (introSeen) play(); else watchIntro(); });
onTap($('watch'), watchIntro);
onTap($('again'), play);

const cards = [...document.querySelectorAll('[data-boost]')];
let status = null;

const percent = x => `${Math.round(x * 100)}%`;
/** What each upgrade changes, now and after picking it. The numbers match src/sim.blood. */
function describe(s) {
  return [
    s.cooldown >= s.cap ? 'As fast as it gets' : `All cooldowns: ${percent(0.91 ** s.cooldown)} → ${percent(0.91 ** (s.cooldown + 1))}`,
    s.damage >= s.cap ? 'As hard as it gets' : `Every hit: ${percent(1 + s.damage * 0.3)} → ${percent(1 + (s.damage + 1) * 0.3)}`,
    s.moreHits >= s.cap ? 'As many as you can carry' : HEROES.map(h => `${h.name} ${h.hits + s.moreHits} → ${h.hits + s.moreHits + 1}`).join('\n'),
  ];
}
function showUpgrades(s) {
  if ($('upgrade').hidden) {
    input.release();
    body.dataset.phase = 'upgrade';
    $('upgrade').hidden = false;
    // A thumb still hammering the attack button must not pick a card.
    $('cards').inert = true;
    setTimeout(() => { $('cards').inert = false; }, 450);
  }
  neon($('upgrade-title'), `Slop wave ${s.wave} cleared`);
  $('upgrade-line').textContent = s.owed === 1 ? 'Pick an upgrade for all three heroes.' : `Pick ${s.owed} upgrades for all three heroes.`;
  const lines = describe(s);
  cards.forEach((card, i) => {
    card.querySelector('span').textContent = lines[i];
    card.disabled = [s.cooldown, s.damage, s.moreHits][i] >= s.cap;
  });
}
function pick(boost) {
  if (paused || $('cards').inert || !game.pick(boost)) return;
  audio.play('pick');
  status[['cooldown', 'damage', 'moreHits'][boost]]++;
  status.owed--;
  if (status.owed > 0) showUpgrades(status);
  else nextWave();
}
cards.forEach((card, i) => onTap(card, () => pick(i)));
addEventListener('keydown', e => {
  const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
  if (i >= 0 && body.dataset.phase === 'upgrade') pick(i);
});

function nextWave() {
  if (game.nextWave()) fight(status.wave + 1);
}

function saveBest(wave) {
  let best = 0;
  try {
    best = Number(localStorage.getItem('best-wave')) || 0;
    if (wave > best) localStorage.setItem('best-wave', wave);
  } catch { /* private mode */ }
  return best;
}
function showEnd(s) {
  const best = saveBest(s.wave);
  $('end-line').textContent = `You reached slop wave ${s.wave}. ${s.wave > best ? 'That is your best run yet.' : `Your best is wave ${best}.`}`;
  $('end-smashed').textContent = s.smashed;
  $('end-streak').textContent = s.bestStreak;
  $('end-upgrades').textContent = s.cooldown + s.damage + s.moreHits;
  $('end-hits').textContent = s.hits;
  $('title-card').hidden = true;
  $('end-card').hidden = false;
  body.dataset.phase = 'menu';
  $('again').focus({ preventScroll: true });
}

function signFor(s, corruption) {
  if (s.phase === CLEARED) return ['BUILD PASSED', ['lint ....... ok', 'types ...... ok', 'lookup ..... ok', '> more slop inbound'], false];
  const hot = corruption > 0.75;
  return [hot ? 'LOST CONTACT' : 'RUNNER 04', [`lint ... ${Math.ceil(s.errors * 0.6)} err`, `types .. ${Math.floor(s.errors * 0.4)} err`, `lookup . ${hot ? '??' : '...'}`, hot ? '> breach in runner' : '> fix or time out'], hot];
}

const stats = query.has('stats') ? { times: [], work: 0, shown: 0 } : null;
if (stats) $('stats').hidden = false;
function showStats(now, ms, work, frame) {
  stats.times.push(ms);
  stats.work += (work - stats.work) * 0.05;
  if (stats.times.length > 120) stats.times.shift();
  if (now - stats.shown < 500) return;
  stats.shown = now;
  const mean = stats.times.reduce((a, b) => a + b, 0) / stats.times.length;
  $('stats').textContent = `${(1000 / mean).toFixed(0)} fps  worst ${Math.max(...stats.times).toFixed(0)} ms  script ${stats.work.toFixed(1)} ms  ${canvas.width}x${canvas.height}  ${frame.count} things  ${frame.status.particles} particles  ${renderer.calls} draws  sound ${audio.state.context} ${audio.state.voices}`;
  window.pipeCrashersAudio = audio;
}

const intro = createIntro({
  game, audio, input, calm,
  draw(frame, close) {
    bars.update(frame.bars, 0);
    renderer.edge = close ? 0.35 : 1;
    renderer.setSign(...signFor(frame.status, frame.camera[19]));
    renderer.render(frame.instances, frame.ranges, frame.camera, calm.checked, bars);
    audio.react(frame.status.events, 0);
    game.notes();
  },
  onDone() {
    introSeen = true;
    try { localStorage.setItem('intro-2-seen', '1'); } catch { /* private mode */ }
    $('watch').hidden = false;
    lastMood = -1;
    game.start();
    fight(1);
  },
});
audio.loadMusic();
if (!introSeen) intro.prepare();

const IDLE = { x: 0, z: 0, buttons: 0 };
let lastSecond = 0;
let lastMood = -1;
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const ms = now - last;
  // Never faster than 60 a second, even on a 120 Hz screen, and half that behind a menu.
  const resting = body.dataset.phase !== 'play' && !intro.running;
  if (ms < 1000 / (resting ? 30 : 60) - 4) return;
  last = now;
  if (paused || sideways.matches) return;
  time += Math.min(ms, 50) / 1000;
  const began = performance.now();
  if (intro.running) return intro.tick(Math.min(ms, 100) / 1000, aspect);
  const playing = body.dataset.phase === 'play';
  const onTitle = body.dataset.phase === 'menu' && !$('title-card').hidden;
  if (onTitle) title.frame(Math.min(ms, 50) / 1000, aspect, calm.checked);
  // A long stall slows the game down instead of skipping ahead.
  const held = playing && !moveOnAt ? input.read() : IDLE;
  const frame = game.frame(Math.min(ms, 50) / 1000, held, aspect, calm.checked);
  const s = status = frame.status;
  bars.update(frame.bars, Math.min(ms, 50) / 1000);
  renderer.edge = onTitle ? 0.35 : 1;
  renderer.setSign(...signFor(s, frame.camera[19]));
  renderer.render(frame.instances, frame.ranges, frame.camera, calm.checked, bars);
  const spots = frame.bars.slice(), view = frame.camera.slice();
  if (!onTitle) audio.react(s.events, s.streak);
  const notes = game.notes();
  if (playing) {
    updateHud(s);
    showNotes(notes, view);
    edges.show(view, spots);
    if (s.phase === PLAYING) lessons?.update(Math.min(ms, 50) / 1000, s, held.buttons); else lessons?.hide();
    if (s.phase === PLAYING && !!s.rampage !== raging) {
      raging = !!s.rampage;
      if (raging) {
        announce('Slop rampage', 'var(--hero)');
        audio.play('earned');
      }
    }
    const second = Math.ceil(s.clock);
    if (s.phase === PLAYING && second <= LOW_CLOCK && second !== lastSecond) audio.play('tick', 1, second <= 3 ? 1.5 : 1);
    lastSecond = second;
    if (!calm.checked && navigator.vibrate) {
      if (s.events & HURT) navigator.vibrate(60);
      else if (s.events & SLAM) navigator.vibrate(25);
    }
    // Let the last smash land before moving on.
    if (s.phase !== PLAYING && !moveOnAt) {
      moveOnAt = time + (s.phase === CLEARED ? 1 : 1.4);
      audio.play(s.phase === CLEARED ? 'cleared' : 'over');
      order(s.phase === CLEARED ? clearedLine(s.wave) : LOST_LINE);
    }
    if (moveOnAt && time >= moveOnAt) {
      if (s.phase === TIMED_OUT) showEnd(s);
      else if (s.owed > 0) showUpgrades(s);
      else nextWave();
    }
  }
  const danger = playing && s.phase === PLAYING && s.clock < LOW_CLOCK;
  const mood = !playing || s.phase !== PLAYING ? 0 : danger || s.rampage ? 1 : Math.min(1, 0.3 + 0.12 * (s.wave - 1));
  if (mood !== lastMood) audio.setMood(lastMood = mood, danger);
  if (!resting) pacer.add(ms);
  if (stats) showStats(now, ms, performance.now() - began, frame);
}
requestAnimationFrame(tick);

$('play').textContent = 'Start run';
$('play').disabled = false;
body.dataset.phase = 'menu';
