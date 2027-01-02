// The red city, with black armour and terminal symbols.
// Colours are linear light. The city and the heroes are built in src/room.blood and src/models.blood.
export const LOOK = {
  sky: [0.085, 0.024, 0.027], ground: [0.006, 0.0015, 0.002], key_: [0.60, 0.47, 0.46],
  envTop: [0.5, 0.42, 0.42], envLeft: [0.42, 0.03, 0.04], envRight: [0.6, 0.03, 0.05],
  lamps: [[-8.5, 3.2, -2, 6, 0.35, 0.4], [8, 3, -1, 7, 0.25, 0.35], [0.8, 1.6, -4.6, 4, 1.5, 0.9]],
  fog: [0.026, 0.0028, 0.0045], fogDensity: 0.055, fogFrom: 21, fogDown: 1.2, city: 1, rain: 1, wet: 0.85, bloom: 0.55, heroLight: 1.4, heroEdge: 0.4,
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
