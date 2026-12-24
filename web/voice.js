// PROTOTYPE, throwaway: a robot general who mumbles the mission. No recordings: each line's letters
// are turned into rough mouth shapes, so it keeps the rhythm of the words without quite saying them.
import { RATE } from './sounds.js';

const TAU = Math.PI * 2;
/** The general: deep and gruff. Pitch in Hz; `mumble` 0 is clear and 1 is all one vowel; `size` below 1 is a
 *  bigger chest; `ring` is how much of the voice is chopped into metal; `low` to `high` is what gets through. */
const GENERAL = { pitch: 82, drop: 0.8, mumble: 0.35, size: 0.9, ring: 0.3, ringHz: 41, drive: 2.6, low: 90, high: 3400 };

const VOWELS = {
  a: [700, 1200], e: [530, 1700], i: [400, 1950], o: [520, 900], u: [560, 1150], y: [320, 2150], ee: [290, 2250], ea: [300, 2200],
  oo: [320, 850], ou: [600, 950], ow: [600, 950], ai: [480, 1950], ay: [480, 1950], er: [460, 1250], ir: [460, 1250], ur: [460, 1250], or: [480, 800], ar: [680, 1050],
};
const BURSTS = { p: 900, b: 700, t: 3600, d: 3000, k: 1900, g: 1600, c: 1900, ck: 1900, q: 1700 };
const HISSES = { s: 4600, z: 4400, x: 4200, f: 3600, v: 3000, th: 3400, sh: 2500, ch: 2700, j: 2400, h: 1500 };

/** The line as a list of sounds: how long, how loud, which mouth shape. */
function sounds(text) {
  const out = [];
  for (const [, word, stop] of text.toLowerCase().matchAll(/([a-z]+)([.,!?]?)/g)) {
    const spoken = /[aeiouy].*[^aeiouy]e$/.test(word) ? word.slice(0, -1) : word;
    const parts = spoken.match(/ee|ea|oo|ou|ow|ai|ay|er|ir|ur|or|ar|ch|sh|th|ck|ng|[a-z]/g);
    const lastVowel = parts.findLastIndex(p => VOWELS[p]);
    let first = true;
    parts.forEach((p, i) => {
      if (VOWELS[p]) {
        out.push({ len: (first ? 0.125 : 0.095) * (stop && i === lastVowel ? 1.7 : 1), voice: first ? 1 : 0.75, mouth: VOWELS[p], beat: true, end: !!stop && i === lastVowel });
        first = false;
      } else if (BURSTS[p]) {
        out.push({ len: 0.03, voice: 'bdg'.includes(p) ? 0.12 : 0 }, { len: 0.018, voice: 0.1, noise: 0.5, hz: BURSTS[p] });
      } else if (HISSES[p]) out.push({ len: 0.055, voice: 'zvj'.includes(p) ? 0.3 : 0.02, noise: 0.3, hz: HISSES[p] });
      else out.push({ len: 0.045, voice: 0.45, mouth: 'lrw'.includes(p) ? [360, 1000] : [250, 1300] });
    });
    out.push({ len: stop ? (stop === ',' ? 0.1 : 0.16) : 0.022, voice: stop ? 0 : 0.2 });
  }
  return out;
}

function filter(q) {
  let low = 0, band = 0;
  const k = 1 / q, r = { low: 0, band: 0, high: 0 };
  return (x, g) => {
    const v1 = (band + g * (x - low)) / (1 + g * (g + k)), v2 = low + g * v1;
    band = 2 * v1 - band;
    low = 2 * v2 - low;
    r.low = v2; r.band = v1 * k; r.high = x - k * v1 - v2;
    return r;
  };
}
const gain = hz => Math.tan(Math.PI * Math.min(hz, RATE * 0.45) / RATE);

/** Samples for one line, spoken fast enough to fit in `seconds`, or at his own pace. */
export function speak(text, seconds = Infinity) {
  const v = GENERAL;
  const list = sounds(text);
  const natural = list.reduce((sum, s) => sum + s.len, 0);
  const pace = Math.min(1.15, (seconds - 0.13) / natural);
  const lead = 0.01;
  const n = Math.round((natural * pace + lead + 0.1) * RATE);
  const out = new Float32Array(n);
  const f1 = filter(7), f2 = filter(9), f3 = filter(9), fn = filter(2.5), lo = filter(0.7), hi = filter(0.7);
  const gLow = gain(v.low), gHigh = gain(v.high);
  let mouth = [450, 1300], loud = 0, noise = 0, hz = 2000, pitch = v.pitch, phase = 0, at = 0, beats = 0;
  let sound = -1, until = lead, now = { voice: 0 }, target = v.pitch;
  let g1 = 0, g2 = 0, g3 = gain(2450 * v.size), gn = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    while (t >= until && sound < list.length) {
      now = list[++sound] ?? { voice: 0, len: 1 };
      until += now.len * pace;
      // An order is barked on a few fixed notes, and drops at the end.
      if (now.beat) target = v.pitch * (now.end ? v.drop : [1.14, 1, 1.06, 0.96][beats++ % 4]);
      if (now.hz) hz = now.hz;
    }
    if (i % 32 === 0) {
      const to = now.mouth ?? mouth;
      const mumbled = [to[0] + (470 - to[0]) * v.mumble, to[1] + (1250 - to[1]) * v.mumble];
      mouth = mouth.map((m, k) => m + ((now.mouth ? mumbled[k] : m) - m) * 0.075);
      pitch += (target - pitch) * 0.12;
      g1 = gain(mouth[0] * v.size); g2 = gain(mouth[1] * v.size); gn = gain(hz);
    }
    loud += ((now.voice ?? 0) - loud) * 0.006;
    noise += ((now.noise ?? 0) - noise) * 0.012;
    phase += pitch / RATE;
    if (phase >= 1) phase -= 1;
    // A throat: air rises slowly and shuts fast.
    const air = phase < 0.6 ? Math.sin(Math.PI * phase / 1.2) ** 2 : phase < 0.72 ? 1 - (phase - 0.6) / 0.12 : 0;
    const buzz = (air - at) * 9 + (air - 0.35) * 0.35;
    at = air;
    const hiss = Math.random() * 2 - 1;
    const source = (buzz + hiss * 0.05) * loud;
    let x = f1(source, g1).band * 1.5 + f2(source, g2).band * 1.1 + f3(source, g3).band * 0.6 + source * 0.12 + fn(hiss, gn).band * noise * 0.5;
    x *= 1 - v.ring + v.ring * Math.sin(TAU * v.ringHz * t) * 1.5;
    x = Math.tanh(x * v.drive);
    x = hi(lo(x, gLow).high, gHigh).low;
    out[i] = x * Math.min(1, i / 60, (n - 1 - i) / 300);
  }
  // The same loudness for every line.
  let sum = 0, count = 0;
  for (const x of out) if (Math.abs(x) > 0.02) { sum += x * x; count++; }
  const k = 0.24 / Math.sqrt(sum / Math.max(1, count));
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * k * 1.1);
  return out;
}
