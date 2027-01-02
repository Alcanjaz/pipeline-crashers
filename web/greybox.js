// The grey map of the map and camera prototype: its light, and arrows to errors the camera doesn't show.
// ?variant=today is the room as it was before.
import { LOOK } from './looks.js';

export const today = new URLSearchParams(location.search).get('variant') === 'today';
if (!today) {
  Object.assign(LOOK, {
    sky: [0.42, 0.43, 0.46], ground: [0.10, 0.10, 0.11], key_: [1.5, 1.46, 1.4],
    envTop: [0.5, 0.5, 0.5], envLeft: [0.2, 0.2, 0.22], envRight: [0.2, 0.2, 0.22],
    lamps: LOOK.lamps.map(l => [...l.slice(0, 3), 0, 0, 0]),
    fog: [0.055, 0.057, 0.064], fogDensity: 0.03, rain: 0, wet: 0, heroLight: 0.5,
  });
}

const css = `
#edges { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
#edges i { position: absolute; left: 0; top: 0; width: 22px; height: 26px; margin: -13px 0 0 -11px; background: #ff2a3c; clip-path: polygon(0 0, 100% 50%, 0 100%, 30% 50%); }
body:not([data-phase=play]) #edges { display: none; }
`;

export function createEdges() {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  const edges = document.createElement('div');
  edges.id = 'edges';
  edges.setAttribute('aria-hidden', 'true');
  document.body.append(edges);
  const marks = Array.from({ length: 9 }, () => edges.appendChild(document.createElement('i')));

  /** Points at the screen's edge towards a place the camera does not show. Returns whether it used the mark. */
  function point(mark, cam, x, y, z, big) {
    const w = cam[3] * x + cam[7] * y + cam[11] * z + cam[15];
    let px = cam[0] * x + cam[4] * y + cam[8] * z + cam[12];
    let py = cam[1] * x + cam[5] * y + cam[9] * z + cam[13];
    if (w > 0.1 && Math.abs(px / w) < 0.97 && Math.abs(py / w) < 0.97) return false;
    // Behind the camera: down and to its side.
    if (w <= 0.1) py = -Math.abs(w) - Math.abs(py);
    const k = 1 / Math.max(Math.abs(px) / 0.94, Math.abs(py) / 0.86, 1e-3);
    px *= k;
    py *= k;
    const sx = (px + 1) / 2 * innerWidth, sy = (1 - py) / 2 * innerHeight;
    mark.style.transform = `translate(${sx}px, ${sy}px) rotate(${Math.atan2(-py * innerHeight, px * innerWidth)}rad) scale(${big})`;
    return true;
  }

  return {
    /** `bars` is every error, as `pc_bars` writes it. */
    show(cam, bars) {
      let used = 0;
      for (let i = 0; i < bars[0] && used < marks.length; i++) {
        const at = 1 + i * 6;
        if (point(marks[used], cam, bars[at + 1], 0.8, bars[at + 3], 0.7 + 0.4 * Math.min(1, bars[at + 5]))) used++;
      }
      marks.forEach((m, i) => { m.style.display = i < used ? '' : 'none'; });
    },
  };
}
