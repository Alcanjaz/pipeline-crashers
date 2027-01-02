// Plays the effects in effects.flac and the music in music/. Browsers stay silent until the player
// taps something, so nothing is heard before `wake`.
import { RATE } from './voice.js';

// The event bits from src/sim.blood, and what each one sounds like.
const EVENTS = [
  [1 << 0, 'smash'], [1 << 1, 'hurt'], [1 << 2, 'slam'], [1 << 3, 'swap'], [1 << 4, 'slash'], [1 << 5, 'shot'],
  [1 << 6, 'jump'], [1 << 7, 'charge'], [1 << 8, 'beam'], [1 << 9, 'blink'], [1 << 10, 'dash'], [1 << 11, 'chip'],
  [1 << 12, 'earned'], [1 << 13, 'reloaded'], [1 << 14, 'bigSmash'], [1 << 15, 'alert'], [1 << 16, 'finisher'],
  [1 << 17, 'block'], [1 << 18, 'break'],
];
const MAX_VOICES = 24;
const SHORTEST_GAP = 0.045;
const MUSIC_VOLUME = 0.62;

// "Last Runner" (music/score/last_runner.blood): three loops that always play together.
const LAYERS = ['low', 'mid', 'high'];
// 24 bars of 4 beats at 140 beats a minute.
const LOOP_SECONDS = 96 * 60 / 140;
// Every file starts and ends with a little of its own loop, so silence added by the browser's
// decoder never lands inside it.
const LOOP_FROM = 0.1;
const clamp01 = x => Math.min(1, Math.max(0, x));

async function load(path) {
  const reply = await fetch(path);
  if (!reply.ok) throw new Error(`No sound: ${path} ${reply.status}`);
  return reply;
}
// Older Safari only answers through the callbacks.
const decode = (context, bytes) => new Promise((done, fail) => context.decodeAudioData(bytes, done, fail));

export function createAudio() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  const lastPlayed = new Map();
  let sheet = null, speech = null, line = null, ducked = false, over = false;
  let ctx = null, effects = null, songs = null, high = null, mid = null, sources = null, loading = false;
  // The music's three loops once they are decoded, and when the score of the intro started.
  let loops = null, scoreAt = null;
  let soundOn = true, musicOn = true, resting = false, voices = 0;

  // Every effect is in one file, and effects.json says where each starts and how long it is, in
  // seconds. It is decoded right away, so the first tap already has sound.
  const Decoder = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
  if (Decoder) {
    Promise.all([
      load('effects.json').then(reply => reply.json()),
      load('effects.flac').then(reply => reply.arrayBuffer()).then(bytes => decode(new Decoder(2, 1, 44100), bytes)),
    ]).then(([at, buffer]) => { sheet = { at, buffer }; }).catch(error => console.warn(error));
  }

  /** Loads the music's three loops. Needs no tap, so the intro can start with its score. */
  async function loadMusic() {
    if (loops || loading || !(ctx || Decoder)) return;
    loading = true;
    try {
      loops = await Promise.all(LAYERS.map(async layer => {
        const reply = await load(`music/last_runner-${layer}.m4a`);
        return decode(ctx ?? new Decoder(2, 1, 48000), await reply.arrayBuffer());
      }));
      if (ctx && !sources) startMusic();
    } catch (error) { console.warn(error); }
    loading = false;
  }

  /** Starts the three loops on the same sample, from the top. Returns when that is. */
  function startMusic() {
    for (const s of sources ?? []) s.stop();
    const at = ctx.currentTime + 0.05;
    sources = loops.map((buffer, i) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = LOOP_FROM;
      source.loopEnd = LOOP_FROM + LOOP_SECONDS;
      source.connect([songs, mid, high][i]);
      source.start(at, LOOP_FROM);
      return source;
    });
    return at;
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
        // The music is mastered already. Through the limiter, every kick would push the effects down.
        songs.connect(ctx.destination);
        high = ctx.createGain();
        high.gain.value = 0;
        high.connect(songs);
        mid = ctx.createGain();
        mid.gain.value = 0;
        mid.connect(songs);
        applyMix();
        if (loops) startMusic();
        else loadMusic();
      }
      // iPhones also stop the sound for calls and alarms; the next tap brings it back.
      if (!resting && ctx.state !== 'running') ctx.resume().catch(() => {});
    },
    /** Silences everything while the game is paused or hidden. */
    rest(on) {
      resting = on;
      if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {});
    },
    loadMusic,
    /** Plays the music from the top for the intro: the drums come in after `drums` seconds and everything after
     *  `peak`. False if it can't yet. */
    startScore(drums, peak) {
      if (!loops || ctx?.state !== 'running') return false;
      scoreAt = startMusic();
      for (const [layer, from] of [[mid, drums], [high, peak]]) {
        layer.gain.cancelScheduledValues(0);
        layer.gain.setValueAtTime(0, ctx.currentTime);
        layer.gain.setValueAtTime(1, scoreAt + from - 0.01);
      }
      return true;
    },
    /** Seconds into the score, or null when it is not playing. */
    get scoreTime() { return scoreAt === null ? null : Math.max(0, ctx.currentTime - scoreAt); },
    /** Hands the music back to `setMood`. */
    endScore() {
      if (scoreAt === null) return;
      scoreAt = null;
      for (const layer of [mid, high]) {
        const now = layer.gain.value;
        layer.gain.cancelScheduledValues(0);
        layer.gain.setValueAtTime(now, ctx.currentTime);
      }
    },
    setSound(on) { soundOn = on; applyMix(); },
    setMusic(on) { musicOn = on; applyMix(); },
    /** `heat` from 0 to 1 brings in the drums, then the peak; `hurry` speeds the song up a little. */
    setMood(heat, hurry) {
      if (!ctx) return;
      glide(mid.gain, clamp01(heat / 0.3), 0.6);
      glide(high.gain, clamp01((heat - 0.3) / 0.5), 1.2);
      if (sources) for (const s of sources) glide(s.playbackRate, hurry ? 1.08 : 1, 0.6);
    },
    play(name, volume = 1, rate = 1) {
      if (!ctx || !soundOn) return;
      // Until the very first tap has woken the sound up, it can wait: it plays as soon as that happens.
      if (ctx.state !== 'running' && ctx.currentTime > 0) return;
      const now = ctx.currentTime;
      if (voices >= MAX_VOICES || now - (lastPlayed.get(name) ?? -1) < SHORTEST_GAP) return;
      const slice = sheet?.at[name];
      if (!slice) return;
      lastPlayed.set(name, now);
      const source = ctx.createBufferSource();
      source.buffer = sheet.buffer;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(effects);
      voices++;
      source.onended = () => { voices--; gain.disconnect(); };
      source.start(0, slice[0], slice[1]);
    },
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
    get state() { return { context: ctx?.state ?? 'none', voices, ready: !!sheet, music: !!sources, mid: mid?.gain.value ?? 0, heat: high?.gain.value ?? 0, played: Object.fromEntries(lastPlayed) }; },
    get context() { return ctx; },
  };
}
