// Teaches the controls in the first wave: one short line at a time, and each goes away when the player does it.
// Whoever already knows a move never reads its line.

const ACTION = 1, RAPID = 2, HURT = 2;
/** Seconds before the first line, between two of them, and how long the one about getting hit stays. */
const FIRST = 1.6, GAP = 0.5, HURT_SECONDS = 4;
/** Metres that count as having walked, and seconds of fighting before swapping is explained. */
const WALKED = 2, SWAP_AFTER = 5;

const LINES = {
  move: { touch: 'Drag on the left to run', keys: 'WASD or arrows to run' },
  attack: { touch: 'Tap Slash to attack', keys: 'J or Space to attack', button: 'action' },
  rapid: { touch: 'Tap Dash to cut through them', keys: 'K or Shift to dash through them', button: 'rapid' },
  swap: { touch: 'Tap Swap for the next hero', keys: 'L or Q for the next hero', button: 'swap' },
};

/** `show` gets the line and the id of the button it is about, or nothing to clear it. `onDone` runs once, when
 *  everything is learnt. */
export function createLessons({ touch, show, onDone }) {
  const left = Object.keys(LINES);
  let line = null, wait = FIRST, last = null, walked = 0, fought = 0, hurt = 0, warned = false, done = false;

  function put(next, text, button) {
    if (next === line) return;
    line = next;
    show(text, button);
  }
  function learn(name) {
    const i = left.indexOf(name);
    if (i < 0) return;
    left.splice(i, 1);
    if (line === name) { put(null); wait = GAP; }
  }

  return {
    /** Once a frame while fighting, with the numbers of `pc_status` and the buttons held. */
    update(dt, { x, z, hero, events }, buttons) {
      if (done) return;
      // A dash is not walking.
      if (last) walked += Math.min(0.2, Math.hypot(x - last.x, z - last.z));
      if (walked > WALKED) learn('move');
      if (buttons & ACTION) learn('attack');
      if (buttons & RAPID) learn('rapid');
      if (last && hero !== last.hero) learn('swap');
      last = { x, z, hero };
      if (!left.includes('attack')) fought += dt;

      if (events & HURT && !warned) {
        warned = true;
        hurt = HURT_SECONDS;
        put('hurt', 'Every hit costs 5 seconds');
      }
      if (hurt > 0) {
        if ((hurt -= dt) > 0) return;
        put(null);
        wait = GAP;
      }
      if (!left.length) { done = true; onDone(); return; }
      if ((wait -= dt) > 0) return;
      const next = left[0];
      if (next === 'swap' && fought < SWAP_AFTER) return;
      const { button, [touch ? 'touch' : 'keys']: text } = LINES[next];
      put(next, text, button);
    },
    /** When the fight stops: a wave is over, or the player left. */
    hide() { hurt = 0; put(null); },
  };
}
