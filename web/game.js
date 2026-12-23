// Loads the Blood game, feeds it input, and shows what it returns.
import { createRenderer } from './render.js';
import { createInput } from './input.js';

const MAX_INSTANCES = 3200;
const INSTANCE_FLOATS = 16;
const MODELS = 25;
const CAMERA_FLOATS = 36;
// The order of the numbers from `pc_status` in src/browser.blood.
const HUD = ['phase', 'clock', 'errors', 'combo', 'bestCombo', 'hero', 'charges', 'maxCharges', 'reload', 'rapid', 'hits', 'events', 'particles'];
const PLAYING = 1, PASSED = 2;
const HURT = 2, SLAM = 4;
const ERRORS = 100;
const HEROES = [
  { name: 'Lin', color: 'var(--lin)', action: 'Slash', rapid: 'Dash' },
  { name: 'Enforce', color: 'var(--enforce)', action: 'Shoot', rapid: 'Jump' },
  { name: 'Looker', color: 'var(--looker)', action: 'Blast', rapid: 'Blink' },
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

  const sizeCount = 3 + MODELS * 2;
  const sizeAt = alloc(sizeCount);
  if (wasm.pc_model_sizes(sizeAt, sizeCount) !== sizeCount) throw new Error('The model list does not match.');
  const sizes = ints(sizeAt, sizeCount).slice();
  const vertAt = alloc(sizes[1]), triAt = alloc(sizes[2]);
  if (!wasm.pc_model_data(vertAt, sizes[1], triAt, sizes[2])) throw new Error('The models did not load.');
  const models = {
    verts: floats(vertAt, sizes[1]).slice(),
    tris: ints(triAt, sizes[2]).slice(),
    firsts: Array.from({ length: MODELS }, (_, i) => sizes[3 + i * 2]),
    counts: Array.from({ length: MODELS }, (_, i) => sizes[4 + i * 2]),
  };

  const app = wasm.pc_open(Number(query.get('seed')) || (Math.random() * 2 ** 31) >>> 0);
  const instanceFloats = MAX_INSTANCES * INSTANCE_FLOATS;
  const instanceAt = alloc(instanceFloats), rangeAt = alloc(MODELS * 2);
  const cameraAt = alloc(CAMERA_FLOATS), statusAt = alloc(HUD.length);
  const status = {};
  return {
    models,
    start: () => wasm.pc_start(app),
    frame(dt, input, aspect, calm) {
      const count = wasm.pc_frame(app, dt, input.x, input.z, input.buttons, aspect, calm ? 1 : 0, instanceAt, instanceFloats, rangeAt, MODELS * 2, cameraAt, CAMERA_FLOATS);
      wasm.pc_status(app, statusAt, HUD.length);
      const values = floats(statusAt, HUD.length);
      HUD.forEach((name, i) => { status[name] = values[i]; });
      return { count, status, instances: floats(instanceAt, count * INSTANCE_FLOATS), ranges: ints(rangeAt, MODELS * 2), camera: floats(cameraAt, CAMERA_FLOATS) };
    },
  };
}

const formatClock = s => { const t = Math.ceil(Math.max(0, s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/** Changes the page only where a value is new. */
function createHud() {
  const last = {};
  const changed = (key, value) => last[key] !== value && (last[key] = value, true);
  return s => {
    if (changed('errors', s.errors)) $('errors').textContent = s.errors;
    const clock = formatClock(s.clock);
    if (changed('clock', clock)) $('clock').textContent = clock;
    if (changed('late', s.clock < 15)) $('clock').classList.toggle('late', s.clock < 15);
    if (changed('combo', s.combo)) {
      const combo = $('combo');
      combo.textContent = s.combo > 2 ? `×${s.combo}` : '';
      combo.classList.remove('bump');
      void combo.offsetWidth;
      combo.classList.add('bump');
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
  const WINDOW = 45, SLOW = 1000 / 50, SMALLEST = 0.5;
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

const calm = $('calm');
const saved = (() => { try { return localStorage.getItem('calm'); } catch { return null; } })();
calm.checked = saved ? saved === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches;
calm.addEventListener('change', () => { try { localStorage.setItem('calm', calm.checked ? '1' : '0'); } catch { /* private mode */ } });

const sideways = matchMedia('(orientation: portrait) and (pointer: coarse)');
const touch = matchMedia('(pointer: coarse)');
let paused = false;
let endAt = 0;

function pause() {
  if (body.dataset.phase !== 'play') return;
  paused = true;
  input.release();
  $('paused').hidden = false;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
sideways.addEventListener('change', () => { if (sideways.matches) pause(); });
addEventListener('keydown', e => { if (e.code === 'Escape') pause(); });
$('paused').addEventListener('click', () => { paused = false; $('paused').hidden = true; });

function play() {
  game.start();
  input.release();
  endAt = 0;
  body.dataset.phase = 'play';
  document.activeElement?.blur();
  if (touch.matches && document.documentElement.requestFullscreen) {
    // Works on Android. iPhones have no full screen for pages; there it plays inside Safari.
    document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  }
}
$('play').addEventListener('click', play);
$('again').addEventListener('click', play);

function showEnd(s) {
  const won = s.phase === PASSED;
  $('end-title').textContent = won ? 'Build passed' : 'CI timed out';
  $('end-line').textContent = won
    ? `Every error smashed with ${formatClock(s.clock)} left.`
    : `${s.errors} ${s.errors === 1 ? 'error' : 'errors'} still in the build.`;
  $('end-smashed').textContent = ERRORS - s.errors;
  $('end-combo').textContent = `×${s.bestCombo}`;
  $('end-hits').textContent = s.hits;
  $('title-card').hidden = true;
  $('end-card').hidden = false;
  body.dataset.phase = 'menu';
  $('again').focus({ preventScroll: true });
}

function signFor(s, corruption) {
  if (s.phase === PASSED) return ['BUILD PASSED', ['lint ....... ok', 'types ...... ok', 'lookup ..... ok', '> deploying'], false];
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
  $('stats').textContent = `${(1000 / mean).toFixed(0)} fps  worst ${Math.max(...stats.times).toFixed(0)} ms  script ${stats.work.toFixed(1)} ms  ${canvas.width}x${canvas.height}  ${frame.count} things  ${frame.status.particles} particles  ${renderer.calls} draws`;
}

const IDLE = { x: 0, z: 0, buttons: 0 };
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const ms = now - last;
  last = now;
  if (paused || sideways.matches) return;
  const began = performance.now();
  const playing = body.dataset.phase === 'play';
  // A long stall slows the game down instead of skipping ahead.
  const frame = game.frame(Math.min(ms, 50) / 1000, playing && !endAt ? input.read() : IDLE, aspect, calm.checked);
  const s = frame.status;
  renderer.setSign(...signFor(s, frame.camera[19]));
  renderer.render(frame.instances, frame.ranges, frame.camera, calm.checked);
  if (playing) {
    updateHud(s);
    if (!calm.checked && navigator.vibrate) {
      if (s.events & HURT) navigator.vibrate(60);
      else if (s.events & SLAM) navigator.vibrate(25);
    }
    // Let the last smash land before the result covers it.
    if (s.phase !== PLAYING && !endAt) endAt = now + 1400;
    if (endAt && now >= endAt) showEnd(s);
  }
  pacer.add(ms);
  if (stats) showStats(now, ms, performance.now() - began, frame);
}
requestAnimationFrame(tick);

$('play').textContent = 'Start run';
$('play').disabled = false;
body.dataset.phase = 'menu';
