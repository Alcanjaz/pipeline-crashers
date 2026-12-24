// Every sound in the game, made from arithmetic. Each function returns plain samples, so
// there is nothing to download and nothing that needs a browser to check.

export const RATE = 32000;
const TAU = Math.PI * 2;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2 ** 31 - 1; };
}

/** Runs `at(t, i)` for every sample. Both ends are faded a little so nothing clicks. */
function make(seconds, at) {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = at(i / RATE, i) * Math.min(1, i / 24, (n - 1 - i) / 200);
  return out;
}
/** Scales to a peak, so loudness is set in one place. */
function level(samples, peak) {
  let top = 1e-6;
  for (const x of samples) top = Math.max(top, Math.abs(x));
  const k = peak / top;
  for (let i = 0; i < samples.length; i++) samples[i] *= k;
  return samples;
}
const fall = (t, seconds) => Math.exp(-t / seconds);
const drive = x => Math.tanh(x);
/** Folds a low thump back up on itself, so phone speakers have something they can play. */
const growl = x => Math.sin(4 * Math.tanh(x));

/** A tone whose pitch can move: call with the pitch for each sample. */
function tone(shape = Math.sin) {
  let phase = 0;
  return hz => { phase = (phase + hz / RATE) % 1; return shape(phase * TAU); };
}
const saw = p => p / Math.PI - 1;
const square = p => (p < Math.PI ? 1 : -1);

/** Two-pole filter. Returns low, band and high at once; the cutoff can move. */
function filter(q = 0.7) {
  let low = 0, band = 0;
  const r = { low: 0, band: 0, high: 0 };
  return (x, hz) => {
    const g = Math.tan(Math.PI * Math.min(hz, RATE * 0.45) / RATE), k = 1 / q;
    const v1 = (band + g * (x - low)) / (1 + g * (g + k));
    const v2 = low + g * v1;
    band = 2 * v1 - band;
    low = 2 * v2 - low;
    r.low = v2; r.band = v1; r.high = x - k * v1 - v2;
    return r;
  };
}

function whoosh(seconds, from, to, seed, q = 1.6) {
  const noise = rng(seed), f = filter(q);
  return make(seconds, t => {
    const u = t / seconds;
    return f(noise(), from * (to / from) ** u).band * Math.sin(Math.PI * Math.sqrt(u)) ** 1.5;
  });
}
function add(base, extra, at = 0, gain = 1) {
  const start = Math.round(at * RATE);
  for (let i = 0; i < extra.length && start + i < base.length; i++) base[start + i] += extra[i] * gain;
  return base;
}
function metal(seconds, pitches) {
  const tones = pitches.map(() => tone());
  return make(seconds, t => pitches.reduce((sum, hz, i) => sum + tones[i](hz) * fall(t, seconds / (3 + i)), 0) / pitches.length);
}
/** A heavy break: a thump, a crack, and shards landing after it. */
function shatter(seconds, weight, seed) {
  const noise = rng(seed), pick = rng(seed + 7), f = filter(0.8), body = tone();
  const out = make(seconds, t => {
    const thump = body(55 * weight + 170 * weight * fall(t, 0.025)) * fall(t, 0.07 / weight);
    return drive(1.6 * (thump + 0.5 * growl(1.3 * thump) * fall(t, 0.06) + 1.5 * f(noise(), 900 + 5600 * fall(t, 0.045)).low * fall(t, 0.055 / weight)));
  });
  for (let i = 0; i < 7; i++) {
    const hz = 1400 + Math.abs(pick()) * 3600;
    add(out, metal(0.07, [hz, hz * 1.47, hz * 2.09]), 0.04 + Math.abs(pick()) * (seconds - 0.14), 0.16 * (1 - i * 0.09));
  }
  return out;
}
function notes(seconds, list, shape, length) {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (const [at, hz] of list) {
    const osc = tone(shape), f = filter(0.9);
    add(out, make(length, t => f(osc(hz), 900 + 4000 * fall(t, length / 4)).low * fall(t, length / 3)), at);
  }
  return out;
}

const EFFECTS = {
  slash: () => level(add(whoosh(0.13, 1800, 6500, 3), metal(0.1, [3100, 4650]), 0.015, 0.12), 0.32),
  finisher: () => level(add(whoosh(0.34, 1200, 7500, 5), metal(0.32, [1760, 2637, 4186]), 0.03, 0.35), 0.5),
  chip: () => {
    const noise = rng(11), f = filter(1.2), body = tone();
    return level(make(0.08, t => f(noise(), 2600).band * fall(t, 0.012) + body(240) * fall(t, 0.016) * 0.7), 0.3);
  },
  block: () => level(metal(0.09, [420, 613]), 0.32),
  break: () => level(add(shatter(0.22, 1.5, 91), metal(0.3, [1760, 2349]), 0.01, 0.5), 0.5),
  smash1: () => level(shatter(0.36, 1, 21), 0.6),
  smash2: () => level(shatter(0.33, 1.15, 35), 0.6),
  smash3: () => level(shatter(0.4, 0.9, 58), 0.6),
  bigSmash: () => level(shatter(0.7, 0.6, 77), 0.85),
  shot: () => {
    // A clean, heavy hit, which then sticks and breaks up like a corrupted recording.
    const noise = rng(91), pick = rng(97), f = filter(0.8), body = tone(), sub = tone();
    const hit = make(0.95, t => {
      const crack = f(noise(), 380 + 11000 * fall(t, 0.035)).low * fall(t, 0.06);
      const boom = body(34 + 210 * fall(t, 0.028)) * fall(t, 0.16) + 0.6 * sub(46) * fall(t, 0.2);
      return drive(3.4 * (1.5 * crack + boom + 0.5 * growl(1.6 * boom) * fall(t, 0.14)));
    });
    // The same beat the symbols jump at on screen (`put_symbols` in src/scene.blood).
    const BEAT = 1 / 22;
    const beats = Array.from({ length: 21 }, (_, b) => ({ stuck: b < 6 ? b % 3 !== 0 : pick() > 0.1, hz: 260 * 2 ** (Math.abs(pick()) * 3.6), chirps: b > 0 && pick() > -0.45 }));
    const data = tone(square);
    let held = 0;
    const out = make(0.95, (t, i) => {
      const b = Math.floor(t / BEAT), into = t - b * BEAT, { stuck, hz, chirps } = beats[b];
      // Stuck beats play the first moment of the hit again, quieter each time.
      const x = stuck ? hit[Math.floor(into * RATE)] * 1.1 * fall(t, 0.32) : hit[i];
      const chirp = data(hz * (into < BEAT / 2 ? 1 : 1.5)) * (chirps ? 0.38 * fall(t, 0.42) : 0);
      // Fewer and rougher samples as it goes on.
      if (i % (1 + Math.min(11, b * 2)) === 0) held = Math.round(drive(1.3 * (x + chirp)) * 16) / 16;
      return held;
    });
    // The pump: back, then forward.
    add(out, metal(0.07, [1500, 2300, 3900]), 0.4, 0.16);
    return level(add(out, metal(0.08, [1150, 2050, 3300]), 0.51, 0.2), 1);
  },
  jump: () => level(whoosh(0.5, 240, 2600, 101, 1.1), 0.5),
  slam: () => {
    const noise = rng(111), f = filter(0.7), body = tone();
    return level(make(0.95, t => {
      const thump = body(38 + 110 * fall(t, 0.06)) * fall(t, 0.22);
      return drive(1.8 * (thump + 0.45 * growl(1.4 * thump) * fall(t, 0.2) + 1.5 * f(noise(), 320 + 4200 * fall(t, 0.08)).low * fall(t, 0.16)));
    }), 0.95);
  },
  charge: () => {
    const a = tone(saw), b = tone(saw), f = filter(3);
    return level(make(0.4, t => { const u = t / 0.4, hz = 130 * 2 ** (u * 2.2); return f(a(hz) + b(hz * 1.503), 500 + 4200 * u * u).low * u; }), 0.38);
  },
  beam: () => {
    const a = tone(saw), b = tone(saw), c = tone(), noise = rng(131), f = filter(1.4);
    return level(make(0.56, t => {
      const hz = 98 + 260 * fall(t, 0.03), wobble = 1 + 0.02 * Math.sin(t * TAU * 31);
      return drive(1.8 * (f(a(hz * wobble) + b(hz * 1.01) + noise() * 0.5, 900 + 5200 * fall(t, 0.16)).low + c(49)) * Math.min(1, (0.56 - t) / 0.2));
    }), 0.7);
  },
  blink: () => {
    const a = tone(), b = tone();
    return level(make(0.24, t => { const hz = t < 0.09 ? 1900 * fall(t, 0.05) : 260 * 2 ** ((t - 0.09) * 22); return (a(hz) + 0.5 * b(hz * 2.01)) * Math.sin(Math.PI * t / 0.24); }), 0.4);
  },
  dash: () => level(add(whoosh(0.26, 5200, 700, 151, 1.3), metal(0.2, [2093, 3136]), 0.02, 0.16), 0.5),
  swap: () => {
    const body = tone();
    const out = make(0.3, t => (t < 0.13 ? 0 : body(60 + 110 * fall(t - 0.13, 0.03)) * fall(t - 0.13, 0.05)));
    return level(add(out, notes(0.3, [[0, 392], [0.06, 587]], square, 0.1), 0, 0.25), 0.55);
  },
  hurt: () => {
    const a = tone(square), noise = rng(171), f = filter(0.9);
    return level(make(0.42, t => drive(2 * f(a(70 + 210 * fall(t, 0.09)) + noise() * fall(t, 0.05), 400 + 2600 * fall(t, 0.08)).low) * fall(t, 0.13)), 0.8);
  },
  reloaded: () => {
    const out = new Float32Array(Math.round(0.16 * RATE));
    add(out, metal(0.05, [1500, 2700]));
    return level(add(out, metal(0.07, [2100, 3300, 5100]), 0.07), 0.26);
  },
  alert: () => level(notes(0.14, [[0, 1319], [0.055, 1319]], square, 0.05), 0.13),
  earned: () => level(notes(0.6, [[0, 587], [0.07, 740], [0.14, 880], [0.21, 1175]], saw, 0.36), 0.42),
  pick: () => level(notes(0.6, [[0, 294], [0, 440], [0.05, 587], [0.1, 880]], saw, 0.45), 0.45),
  cleared: () => level(notes(1.7, [[0, 147], [0, 294], [0, 440], [0.16, 587], [0.32, 740], [0.48, 880]], saw, 1.2), 0.55),
  wave: () => {
    const a = tone(saw), b = tone(saw), c = tone(saw), f = filter(1.3);
    return level(make(1.5, t => drive(2 * f(a(73.4) + b(73.9) + c(110.4), 160 + 1700 * Math.min(1, t / 0.12) * fall(t, 0.5)).low) * Math.min(1, (1.5 - t) / 0.8)), 0.62);
  },
  over: () => {
    const a = tone(saw), b = tone(saw), f = filter(1);
    return level(make(1.9, t => { const hz = 220 * fall(t, 0.75) + 24; return drive(1.6 * f(a(hz) + b(hz * 1.498), 2600 * fall(t, 0.6) + 120).low) * Math.min(1, (1.9 - t) / 0.7); }), 0.65);
  },
  tick: () => level(metal(0.05, [1050, 1580]), 0.24),
};
export const EFFECT_NAMES = Object.keys(EFFECTS);
export const effect = name => EFFECTS[name]();

const BPM = 150, STEP = 60 / BPM / 4, BARS = 8;
export const LOOP_SECONDS = STEP * 16 * BARS;
// One bass note per bar, in D with a flat second for unease.
const ROOTS = [36.71, 36.71, 38.89, 36.71, 36.71, 43.65, 38.89, 32.7];

/** Two loops of the same length: `low` is always there, `high` comes in as things heat up. */
export function music(layer) {
  const length = Math.round(LOOP_SECONDS * RATE);
  const out = new Float32Array(length);
  // Tails wrap round to the start, so the loop has no seam.
  const put = (step, samples, gain) => {
    const start = Math.round(step * STEP * RATE);
    for (let i = 0; i < samples.length; i++) out[(start + i) % length] += samples[i] * gain;
  };
  const noise = rng(201);
  if (layer === 'low') {
    const body = tone();
    const kick = make(0.24, t => { const thump = body(48 + 190 * fall(t, 0.022)) * fall(t, 0.08); return drive(1.8 * thump + 0.5 * growl(1.3 * thump) * fall(t, 0.05)); });
    const bass = ROOTS.map(root => [0.35, 1].map(open => {
      const a = tone(saw), b = tone(saw), f = filter(2.2);
      return make(STEP * 1.6, t => drive(1.7 * f(a(root * 2) + b(root * 2.012), 170 + 1700 * open * fall(t, 0.06)).low) * fall(t, 0.12));
    }));
    const PATTERN = [1, 0, .5, .7, 0, .5, 1, 0, .6, 0, .5, 1, 0, .7, .5, .6];
    for (let bar = 0; bar < BARS; bar++) {
      for (let beat = 0; beat < 4; beat++) put(bar * 16 + beat * 4, kick, 0.9);
      PATTERN.forEach((v, i) => { if (v) put(bar * 16 + i, bass[bar][v === 1 ? 1 : 0], v * 0.75); });
    }
    const a = tone(), b = tone();
    // Whole turns only, so the drone meets itself at the loop point.
    const whole = hz => Math.round(hz * LOOP_SECONDS) / LOOP_SECONDS;
    for (let i = 0; i < length; i++) out[i] += (a(whole(73.42)) + 0.6 * b(whole(110.3))) * 0.1 * (0.7 + 0.3 * Math.sin(TAU * i / length * 4));
    return level(out, 0.5);
  }
  const hatFilter = filter(0.9), snareFilter = filter(0.8), snap = tone();
  const hat = make(0.05, t => hatFilter(noise(), 7500).high * fall(t, 0.012));
  const snare = make(0.2, t => snareFilter(noise(), 1900).band * fall(t, 0.055) + snap(185) * fall(t, 0.04) * 0.6);
  const SCALE = [8, 12, 16, 12, 9.51, 12, 16, 19.03];
  for (let bar = 0; bar < BARS; bar++) {
    for (let i = 0; i < 16; i++) {
      put(bar * 16 + i, hat, i % 4 === 2 ? 0.5 : 0.24);
      if (i % 2 === 0 || bar % 4 === 3) {
        const osc = tone(square), f = filter(1.6), hz = ROOTS[bar] * SCALE[(i * 3 + bar) % 8];
        const pluck = make(0.16, t => f(osc(hz), 500 + 2600 * fall(t, 0.04)).low * fall(t, 0.045));
        put(bar * 16 + i, pluck, 0.26);
        put(bar * 16 + i + 3, pluck, 0.1);
      }
    }
    put(bar * 16 + 4, snare, 0.8);
    put(bar * 16 + 12, snare, 0.8);
    if (bar % 4 === 3) for (const i of [13, 14, 15]) put(bar * 16 + i, snare, 0.35);
  }
  return level(out, 0.42);
}
