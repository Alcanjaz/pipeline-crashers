// PROTOTYPE: three looks for the title screen, on ?variant=a|b|c with a switcher at the top.
// A is the hero on the roof, B is the runner's own terminal, C is a neon sign on the skyline.
// The losing two, the switcher and this note go once the owner has picked.

const NAMES = { a: 'Rooftop', b: 'Runner terminal', c: 'Neon sign' };
const HEROES = [
  ['Lin', 'Fast slashes. Dashes through enemies.', 'var(--lin)'],
  ['Enforce', 'Huge shots, slow reload. Jumps to launch them.', 'var(--enforce)'],
  ['Looker', 'Slow. Blasts a whole line. Blinks away.', 'var(--looker)'],
];
const SHOW_SECONDS = 6;
const $ = id => document.getElementById(id);
const el = (tag, className, text = '') => { const e = document.createElement(tag); e.className = className; e.textContent = text; return e; };
/** A field of view that always shows the same width, whatever the shape of the screen. */
const acrossView = (across, aspect) => 2 * Math.atan(Math.tan(across / 2) / aspect);

export function createMenus(game) {
  const body = document.body, query = new URLSearchParams(location.search);
  let variant = NAMES[query.get('variant')] ? query.get('variant') : 'a';
  let hero = 0, since = 0, time = 0;

  const who = el('div', 'who'), title = $('title-card');
  who.append(el('b', ''), el('span', ''), el('i', ''));
  title.append(who);
  const feed = el('div', 'feed');
  feed.append(el('span', '', 'roof.cam'), el('span', 'watching'));
  title.append(feed);
  const boot = el('pre', 'boot');
  title.append(boot);
  const letters = el('canvas', 'letters');
  letters.setAttribute('aria-hidden', 'true');
  title.querySelector('h1').after(letters);

  function showHero(n, drop) {
    hero = n;
    since = 0;
    const [name, does, color] = HEROES[n];
    who.children[0].textContent = name;
    who.children[1].textContent = does;
    who.style.setProperty('--c', color);
    title.style.setProperty('--c', color);
    who.classList.remove('in');
    void who.offsetWidth;
    who.classList.add('in');
    feed.children[1].textContent = `watching ${name.toLowerCase()}`;
    const mark = { a: [3.2, 9.5, -0.35], b: [0, 7, 0.5], c: [-16.2, -2.9, -Math.PI * 0.47] }[variant];
    game.place(n, ...mark, drop);
  }

  // B: the title is made of the runner's log, and the log comes up as the machine starts.
  const LOG = 'runner 01: signal lost  runner 02: signal lost  runner 03: do not merge it  slop detected upstream  reviewed by: nobody  humans online: 0  '.replaceAll(' ', '·');
  const LINES = ['runner 01 ....... signal lost', 'runner 02 ....... signal lost', 'runner 03 ....... signal lost', 'runner 04 ....... ready', 'humans online ... 0'];
  let cells = null, drawn = -1;
  function measure() {
    if (variant !== 'b' || !title.clientWidth) return;
    const wide = title.clientWidth * 0.98, k = Math.min(devicePixelRatio || 1, 2);
    const stacked = innerHeight > 500;
    const rows = stacked ? 30 : 14, size = Math.min(wide / (stacked ? 76 : 88), innerHeight / (stacked ? 105 : 40));
    const cols = Math.floor(wide / size), high = size * 1.5;
    const mask = document.createElement('canvas');
    mask.width = cols * 4;
    mask.height = rows * 6;
    const m = mask.getContext('2d', { willReadFrequently: true });
    m.fillStyle = '#fff';
    m.textBaseline = 'middle';
    m.font = `900 ${stacked ? 108 : 92}px "Tektur", sans-serif`;
    m.fontStretch = 'condensed';
    const words = stacked ? ['PIPE', 'CRASHERS'] : ['PIPE CRASHERS'];
    words.forEach((w, i) => {
      const t = Math.min(1, mask.width / m.measureText(w).width);
      m.save();
      m.translate(0, (i + 0.54) * mask.height / words.length);
      m.scale(t, 1);
      m.fillText(w, 0, 0);
      m.restore();
    });
    const data = m.getImageData(0, 0, mask.width, mask.height).data;
    const on = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) sum += data[((y * 6 + j) * mask.width + x * 4 + i) * 4 + 3];
      if (sum > 24 * 255 * 0.42) on.push([x, y]);
    }
    letters.width = wide * k;
    letters.height = rows * high * k;
    letters.style.cssText = `width:${wide}px;height:${rows * high}px`;
    cells = { on, cols, rows, size: size * k, high: high * k };
    drawn = -1;
  }
  function drawLetters(calm) {
    const beat = calm ? 0 : Math.floor(time * 9);
    if (!cells || beat === drawn) return;
    drawn = beat;
    const g = letters.getContext('2d');
    g.clearRect(0, 0, letters.width, letters.height);
    g.font = `700 ${cells.high * 0.98}px ui-monospace, Menlo, "Roboto Mono", monospace`;
    g.textBaseline = 'top';
    const typed = calm ? 1 : Math.min(1, time / 0.7);
    // A few rows lose their place every second or so.
    const slipRow = Math.floor(Math.random() * cells.rows), slip = !calm && beat % 11 < 2 ? (Math.random() - 0.5) * 7 : 0;
    for (const [x, y] of cells.on) {
      if (x / cells.cols > typed * 1.15 - y / cells.rows * 0.15) continue;
      const bad = Math.abs(y - slipRow) < 2 && slip;
      const lost = !calm && Math.random() < 0.012;
      g.fillStyle = bad ? '#7a0c1c' : '#7d1723';
      g.fillRect((x + (bad ? slip : 0)) * cells.size, y * cells.high, cells.size + 1, cells.high + 1);
      g.fillStyle = bad ? '#ff2a3c' : lost ? '#ff5560' : '#ffe4da';
      g.fillText(lost ? String.fromCharCode(33 + Math.random() * 90) : LOG[(x + y * 31 + Math.floor(beat / 3)) % LOG.length], (x + (bad ? slip : 0)) * cells.size, y * cells.high);
    }
  }

  function set(next) {
    variant = next;
    body.dataset.menu = variant;
    label.textContent = `${variant.toUpperCase()}: ${NAMES[variant]}`;
    history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(location.search)), variant })}`);
    time = 0;
    showHero(Number(query.get('hero')) % 3 || 0, false);
    measure();
  }

  const bar = el('nav', 'switcher'), label = el('span', '');
  const step = by => { const all = Object.keys(NAMES); set(all[(all.indexOf(variant) + by + all.length) % all.length]); };
  for (const [text, by, name] of [['←', -1, 'Previous look'], ['→', 1, 'Next look']]) {
    const b = el('button', '', text);
    b.type = 'button';
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => step(by));
    bar.append(b);
  }
  bar.children[0].after(label);
  body.append(bar);
  addEventListener('keydown', e => { if (showing()) { if (e.code === 'ArrowLeft') step(-1); else if (e.code === 'ArrowRight') step(1); } });
  addEventListener('resize', measure);
  const showing = () => body.dataset.phase === 'menu' && !title.hidden;
  set(variant);
  document.fonts.load('900 40px Tektur').then(measure);

  return {
    /** Aims the camera. Runs before each frame of the title screen. */
    frame(dt, aspect, calm) {
      if (!showing()) return;
      time += dt;
      since += dt;
      const drift = calm ? 0 : time;
      if (variant !== 'c' && since > SHOW_SECONDS) showHero((hero + 1) % 3, !calm);
      if (variant === 'a') {
        who.style.setProperty('--left', 1 - since / SHOW_SECONDS);
        // Low, a few steps away, swinging slowly round the hero, who stands right of the middle.
        const a = 0.16 + Math.sin(drift * 0.13) * 0.22, [back, high] = [[5.1, 1.55], [7.1, 2.0], [6.3, 2.0]][hero], far = back + Math.sin(drift * 0.19) * 0.25;
        const ex = 3.2 + Math.sin(a) * far, ez = 9.5 + Math.cos(a) * far;
        // Looks past the hero's left shoulder.
        const side = Math.min(1.6, 0.75 * aspect) * back / 5.1;
        game.shot([ex, 0.95 + Math.sin(drift * 0.23) * 0.12, ez], [3.2 - Math.cos(a) * side, high, 9.5 + Math.sin(a) * side], 0.72, false);
      } else if (variant === 'b') {
        const a = 0.5 + Math.sin(drift * 0.25) * 0.35;
        game.shot([Math.sin(a) * 5.4, 3.4, 7 + Math.cos(a) * 5.4], [0, 1.0, 7], 0.75, false);
        boot.textContent = LINES.filter((_, i) => calm || time > 0.1 + i * 0.12).join('\n');
        drawLetters(calm);
      } else {
        const x = Math.sin(drift * 0.11) * 1.2;
        game.shot([-3.2, 1.3, -x * 0.9], [-23, 5.1, -x * 0.35], acrossView(1.16, aspect), true);
      }
    },
  };
}
