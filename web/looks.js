// The red city in the rain, with black armour and terminal symbols.
// Colours are linear light. The roof and the city are built in src/rooftop.blood, the heroes in src/toys.blood.
export const LOOK = {
  sky: [0.15, 0.045, 0.05], ground: [0.014, 0.004, 0.005], key_: [0.85, 0.68, 0.66],
  envTop: [0.5, 0.42, 0.42], envLeft: [0.42, 0.03, 0.04], envRight: [0.6, 0.03, 0.05],
  lamps: [[0, 4.2, -0.5, 9, 1.6, 1.1], [-12, 3.4, 4, 7, 0.35, 0.4], [12, 3.4, 4, 7, 0.35, 0.4]],
  fog: [0.03, 0.0034, 0.0054], fogDensity: 0.022, fogFrom: 34, fogDown: 3, city: 1.8,
  rain: 1, wet: 0.85, bloom: 0.55, heroLight: 1.3, heroEdge: 0.5,
};

/** Every terminal character from space to ~, 16 to a row, white on black. */
export function paintGlyphs() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 640, 384);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 50px ui-monospace, Menlo, "Roboto Mono", monospace';
  for (let i = 1; i < 95; i++) g.fillText(String.fromCharCode(32 + i), (i % 16) * 40 + 20, Math.floor(i / 16) * 64 + 33, 36);
  return c;
}

/** The neon signs, in one picture: four wide ones on the left half, four tall ones on the right. */
export function paintSigns() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const red = '#d41a26', dim = '#8a1019', bone = '#ffc9ae';
  const face = '"HelveticaNeue-CondensedBlack", "Helvetica Neue Condensed", Impact, "Roboto Condensed", "Arial Narrow", sans-serif';
  g.fillStyle = '#04050a';
  g.fillRect(0, 0, 1024, 1024);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [['MERGE', 'HOTEL', bone, red], ['24H', 'CACHE', red, dim], ['NULL', 'BAR', red, bone]].forEach(([a, b, ca, cb], i) => {
    const y = i * 256;
    g.strokeStyle = cb;
    g.lineWidth = 8;
    g.strokeRect(16, y + 16, 480, 224);
    g.fillStyle = ca;
    g.font = `900 112px ${face}`;
    g.fillText(a, 256, y + 88, 440);
    g.fillStyle = cb;
    g.font = `900 82px ${face}`;
    g.fillText(b, 256, y + 186, 440);
  });
  // The fourth wide sign is a terminal somebody left on.
  g.strokeStyle = dim;
  g.strokeRect(16, 784, 480, 224);
  g.textAlign = 'left';
  g.font = '700 34px ui-monospace, Menlo, "Roboto Mono", monospace';
  ['$ ci status', 'runner 01  lost', 'runner 02  lost', 'runner 03  lost', 'runner 04  you_'].forEach((line, i) => {
    g.fillStyle = i === 0 ? bone : i === 4 ? '#ffffff' : red;
    g.fillText(line, 44, 814 + i * 41, 430);
  });
  g.textAlign = 'center';
  [['RAMEN', bone], ['DEPLOY', red], ['LATEST', red], ['NOODLE', bone]].forEach(([word, color], i) => {
    const x = 512 + i * 128;
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 8;
    g.strokeRect(x + 12, 12, 104, 1000);
    g.font = `900 132px ${face}`;
    const step = 960 / word.length;
    [...word].forEach((l, k) => g.fillText(l, x + 64, 38 + step * (k + 0.5), 80));
  });
  return c;
}

/** The letters of the neon title: the whole tube in red, and its hot middle in green. */
export function paintTitle() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 512);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = g.lineCap = 'round';
  g.font = '240px "Nova Square", sans-serif';
  [...'PIECRASH'].forEach((letter, i) => {
    const x = i % 4 * 256 + 128, y = Math.floor(i / 4) * 256 + 136;
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = g.strokeStyle = '#f00';
    g.lineWidth = 3;
    g.fillText(letter, x, y);
    g.strokeText(letter, x, y);
    g.fillStyle = '#0f0';
    g.fillText(letter, x, y);
    // Takes the edges off the green, so only the middle of the tube is left.
    g.globalCompositeOperation = 'multiply';
    g.strokeStyle = '#f00';
    g.lineWidth = 13;
    g.strokeText(letter, x, y);
  });
  return c;
}
