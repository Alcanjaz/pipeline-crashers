// Thumbs and keys, turned into one stick and three buttons.

const ACTION = 1, RAPID = 2, SWAP = 4;
const REACH = 46;
const DEAD_ZONE = 0.16;
const KEYS = { KeyJ: ACTION, Space: ACTION, KeyK: RAPID, ShiftLeft: RAPID, ShiftRight: RAPID, KeyL: SWAP, KeyQ: SWAP };
const MOVES = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] };

export function createInput({ zone, stick, action, rapid, swap }) {
  const knob = stick.firstElementChild;
  const keys = new Set();
  let thumb = null, homeX = 0, homeY = 0, x = 0, z = 0;
  let held = 0;
  // A tap can start and end between two frames, so it is kept until a frame has seen it.
  let tapped = 0;

  const show = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  const dropStick = () => {
    thumb = null;
    x = z = 0;
    stick.classList.remove('live');
    stick.style.left = stick.style.top = '';
    show(0, 0);
  };
  zone.addEventListener('pointerdown', e => {
    if (thumb !== null) return;
    thumb = e.pointerId;
    zone.setPointerCapture(thumb);
    homeX = e.clientX;
    homeY = e.clientY;
    stick.style.left = `${homeX}px`;
    stick.style.top = `${homeY}px`;
    stick.classList.add('live');
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== thumb) return;
    let dx = e.clientX - homeX, dy = e.clientY - homeY;
    const d = Math.hypot(dx, dy);
    if (d > REACH) {
      // The stick follows a thumb that slides too far, so turning back is instant.
      const over = (d - REACH) / d;
      homeX += dx * over;
      homeY += dy * over;
      stick.style.left = `${homeX}px`;
      stick.style.top = `${homeY}px`;
      dx -= dx * over;
      dy -= dy * over;
    }
    show(dx, dy);
    const push = Math.min(1, d / REACH);
    const k = push < DEAD_ZONE ? 0 : push / Math.max(Math.hypot(dx, dy), 1e-3);
    x = dx * k;
    z = dy * k;
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(end, e => { if (e.pointerId === thumb) dropStick(); });
  }

  for (const [button, bit] of [[action, ACTION], [rapid, RAPID], [swap, SWAP]]) {
    const fingers = new Set();
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      fingers.add(e.pointerId);
      button.setPointerCapture(e.pointerId);
      button.classList.add('down');
      held |= bit;
      tapped |= bit;
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(end, e => {
        fingers.delete(e.pointerId);
        if (fingers.size) return;
        button.classList.remove('down');
        held &= ~bit;
      });
    }
    button.addEventListener('contextmenu', e => e.preventDefault());
  }
  zone.addEventListener('contextmenu', e => e.preventDefault());

  const playing = () => document.body.dataset.phase === 'play';
  addEventListener('keydown', e => {
    if (!playing() || !(e.code in KEYS || e.code in MOVES)) return;
    e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    tapped |= KEYS[e.code] ?? 0;
  });
  addEventListener('keyup', e => keys.delete(e.code));

  const release = () => { keys.clear(); held = tapped = 0; dropStick(); };
  addEventListener('blur', release);

  return {
    release,
    /** The stick and buttons for this frame. */
    read() {
      let mx = x, mz = z, buttons = held | tapped;
      tapped = 0;
      for (const code of keys) {
        buttons |= KEYS[code] ?? 0;
        mx += MOVES[code]?.[0] ?? 0;
        mz += MOVES[code]?.[1] ?? 0;
      }
      const d = Math.max(1, Math.hypot(mx, mz));
      return { x: mx / d, z: mz / d, buttons };
    },
  };
}
