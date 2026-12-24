// Plays the sounds from sounds.js. Browsers stay silent until the player taps something,
// so nothing is heard before `wake`.
import { RATE, EFFECT_NAMES, effect, music } from './sounds.js';

// The event bits from src/sim.blood, and what each one sounds like.
const EVENTS = [
  [1 << 0, 'smash'], [1 << 1, 'hurt'], [1 << 2, 'slam'], [1 << 3, 'swap'], [1 << 4, 'slash'], [1 << 5, 'shot'],
  [1 << 6, 'jump'], [1 << 7, 'charge'], [1 << 8, 'beam'], [1 << 9, 'blink'], [1 << 10, 'dash'], [1 << 11, 'chip'],
  [1 << 12, 'earned'], [1 << 13, 'reloaded'], [1 << 14, 'bigSmash'], [1 << 15, 'alert'], [1 << 16, 'finisher'],
  [1 << 17, 'block'], [1 << 18, 'break'],
];
const MAX_VOICES = 18;
const SHORTEST_GAP = 0.045;
const MUSIC_VOLUME = 0.6;

export function createAudio() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  const samples = new Map();
  const buffers = new Map();
  const lastPlayed = new Map();
  let speech = null, line = null, ducked = false, over = false; // PROTOTYPE (intro)
  let ctx = null, effects = null, songs = null, high = null, sources = null;
  let soundOn = true, musicOn = true, resting = false, voices = 0;

  // Built one at a time between frames, so the title screen never stutters.
  const jobs = [...EFFECT_NAMES.map(n => [n, () => effect(n)]), ['music-low', () => music('low')], ['music-high', () => music('high')]];
  (function build() {
    const job = jobs.shift();
    if (!job) return startMusic();
    samples.set(job[0], job[1]());
    setTimeout(build, 4);
  })();

  function bufferFor(name) {
    if (!buffers.has(name) && samples.has(name)) {
      const data = samples.get(name);
      const buffer = ctx.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data, 0);
      buffers.set(name, buffer);
      samples.delete(name);
    }
    return buffers.get(name);
  }

  function startMusic() {
    if (!ctx || sources || !(samples.has('music-high') || buffers.has('music-high'))) return;
    const at = ctx.currentTime + 0.05;
    sources = ['music-low', 'music-high'].map(name => {
      const source = ctx.createBufferSource();
      source.buffer = bufferFor(name);
      source.loop = true;
      source.connect(name === 'music-high' ? high : songs);
      source.start(at);
      return source;
    });
  }

  const glide = (param, value, seconds) => param.setTargetAtTime(value, ctx.currentTime, seconds / 3);

  function applyMix() {
    if (!ctx) return;
    glide(effects.gain, soundOn ? (ducked || over ? 0.45 : 1) : 0, 0.05);
    glide(speech.gain, soundOn ? 1.5 : 0, 0.05);
    glide(songs.gain, musicOn ? MUSIC_VOLUME * (ducked || over ? 0.45 : 1) : 0, 0.2);
  }

  return {
    /** Call from a tap or key press. */
    wake() {
      if (!Context) return;
      if (!ctx) {
        ctx = new Context({ latencyHint: 'interactive' });
        // Keeps a pile of smashes from distorting.
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.ratio.value = 12;
        limiter.attack.value = 0.002;
        limiter.release.value = 0.12;
        // The limiter also turns everything up by about 6 dB; this takes that back.
        const out = ctx.createGain();
        out.gain.value = 0.48;
        limiter.connect(out).connect(ctx.destination);
        effects = ctx.createGain();
        effects.connect(limiter);
        speech = ctx.createGain();
        speech.connect(limiter);
        songs = ctx.createGain();
        songs.gain.value = 0;
        songs.connect(limiter);
        high = ctx.createGain();
        high.gain.value = 0;
        high.connect(songs);
        applyMix();
        startMusic();
      }
      // iPhones also stop the sound for calls and alarms; the next tap brings it back.
      if (!resting && ctx.state !== 'running') ctx.resume().catch(() => {});
    },
    /** Silences everything while the game is paused or hidden. */
    rest(on) {
      resting = on;
      if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {});
    },
    setSound(on) { soundOn = on; applyMix(); },
    setMusic(on) { musicOn = on; applyMix(); },
    /** `heat` from 0 to 1 brings in the drums; `hurry` speeds the song up a little. */
    setMood(heat, hurry) {
      if (!ctx) return;
      glide(high.gain, heat, 1.2);
      if (sources) for (const s of sources) glide(s.playbackRate, hurry ? 1.08 : 1, 0.6);
    },
    play(name, volume = 1, rate = 1) {
      if (!ctx || !soundOn || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      if (voices >= MAX_VOICES || now - (lastPlayed.get(name) ?? -1) < SHORTEST_GAP) return;
      const buffer = bufferFor(name);
      if (!buffer) return;
      lastPlayed.set(name, now);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(effects);
      voices++;
      source.onended = () => { voices--; gain.disconnect(); };
      source.start();
    },
    // PROTOTYPE (intro)
    /** Speaks these samples and cuts off the line before. Nothing to say just stops.
     *  `quiet` turns everything else down until the line ends. */
    say(samples, quiet = false) {
      line?.stop();
      line = null;
      over = quiet && !!ctx && !!samples;
      applyMix();
      if (!ctx || !samples) return;
      const buffer = ctx.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      line = ctx.createBufferSource();
      line.buffer = buffer;
      line.connect(speech);
      line.start();
      const mine = line;
      mine.onended = () => { if (line === mine) { line = null; over = false; applyMix(); } };
    },
    /** Turns everything else down under the voice. */
    duck(on) { ducked = on; applyMix(); },
    /** Plays what happened this frame. A longer streak makes smashes ring higher. */
    react(events, streak) {
      const vary = 0.93 + Math.random() * 0.14;
      for (const [bit, name] of EVENTS) {
        if (!(events & bit)) continue;
        if (name === 'smash') this.play(`smash${1 + Math.floor(Math.random() * 3)}`, 0.95, vary * (1 + Math.min(0.35, streak * 0.004)));
        else if (name === 'alert' || name === 'reloaded' || name === 'earned') this.play(name);
        else this.play(name, 1, vary);
      }
    },
    /** For the tests and the ?stats line. */
    get state() { return { context: ctx?.state ?? 'none', voices, ready: jobs.length === 0, music: !!sources, heat: high?.gain.value ?? 0, played: Object.fromEntries(lastPlayed) }; },
    get context() { return ctx; },
  };
}
