// Damage numbers and enemy health bars, drawn over the finished picture in one draw call.

const QUAD = 9;
const MAX_QUADS = 260;
const SOLID = 10;
const CELL_W = 72, CELL_H = 104;
// Numbers on screen are ten times the real damage, so there are no decimals to read.
const SCALE = 10;
const WEAK = 0.5, STRONG = 1.4;
const GREY = [0.66, 0.63, 0.64], WHITE = [1, 1, 1], LOST = [1, 0.7, 0.22];
const HERO = [[1, 0.68, 0.24], [0.42, 0.88, 1], [1, 0.48, 0.82]];
const IN_HIT = 9, IN_FOE = 6;

const vert = `#version 300 es
precision highp float;
layout(location=0) in vec4 iBox;
layout(location=1) in float iCell;
layout(location=2) in vec4 iTint;
out vec2 vUv;
flat out float vCell;
flat out vec4 vTint;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vUv = vec2((iCell + mix(0.02, 0.98, q.x)) / 11.0, 1.0 - q.y);
  vCell = iCell;
  vTint = iTint;
  gl_Position = vec4(iBox.xy + (q - 0.5) * iBox.zw, 0.0, 1.0);
}`;
const frag = `#version 300 es
precision highp float;
in vec2 vUv;
flat in float vCell;
flat in vec4 vTint;
uniform sampler2D uImage;
out vec4 color;
void main() {
  vec4 t = vCell > 9.5 ? vec4(1.0) : texture(uImage, vUv);
  color = vec4(mix(vec3(0.02, 0.005, 0.01), vTint.rgb, t.r), max(t.r, t.g * 0.9) * vTint.a);
}`;

/** The WebGL half: a strip of digits and one instanced draw. */
export function createMarks(gl, program) {
  const prog = program(gl, vert, frag);
  const strip = document.createElement('canvas');
  strip.width = CELL_W * 11;
  strip.height = CELL_H;
  const c = strip.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, strip.width, strip.height);
  c.globalCompositeOperation = 'lighter';
  c.font = `900 92px ${getComputedStyle(document.documentElement).getPropertyValue('--loud')}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.lineWidth = 12;
  for (let i = 0; i < 10; i++) {
    const x = (i + 0.5) * CELL_W;
    // Red holds the digit, green its thin dark edge.
    c.strokeStyle = '#0f0';
    c.strokeText(i, x, 86, CELL_W - 14);
    c.fillStyle = '#f00';
    c.fillText(i, x, 86, CELL_W - 14);
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, strip);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [i, size, offset] of [[0, 4, 0], [1, 1, 4], [2, 4, 5]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, QUAD * 4, offset * 4);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  return {
    draw(damage, cam, w, h) {
      const count = damage.lay(cam, w, h);
      if (!count) return;
      gl.useProgram(prog.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(prog.at.uImage, 0);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, damage.quads.subarray(0, count * QUAD), gl.DYNAMIC_DRAW);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.disable(gl.BLEND);
    },
  };
}

/** The other half: remembers recent hits and lays out this frame's digits and bars.
 *  Bars show every hit; numbers are only for strong hits and smashes. */
export function createDamage() {
  const quads = new Float32Array(MAX_QUADS * QUAD);
  let pops = [];
  let bars = new Map();
  let used = 0;

  function hit(id, x, y, z, amount, factor, killed, again, hero) {
    const tier = factor < WEAK ? 0 : factor > STRONG ? 2 : 1;
    const live = pops.filter(p => p.id === id && !p.gone);
    // One blast adds up to one number.
    if (again && live.length) {
      const p = live.at(-1);
      p.amount += amount;
      p.tier = Math.max(tier, p.tier);
      p.age = 0;
      Object.assign(p, { x, y, z, hero, gone: killed });
      return;
    }
    if (tier < 2 && !killed) return;
    // Older numbers on the same enemy make room for the new one.
    for (const p of live) p.up += 0.8;
    // Enemies hit together stand together: their numbers stack in rows of three, not on top of each other.
    const n = pops.filter(p => p.age < 0.12 && Math.hypot(p.x - x, p.z - z) < 1.8).length;
    const line = tier === 2 ? 1.45 : 0.95;
    pops.push({ id, x, y, z, amount, tier, hero, age: 0, up: Math.floor(n / 3) * line, side: [0, -1, 1][n % 3] * line * 1.3, gone: killed });
    if (pops.length > 40) pops.shift();
  }

  function update(raw, dt) {
    for (const p of pops) p.age += dt;
    pops = pops.filter(p => p.age < span(p));
    let at = 2;
    const hits = raw[0], foes = raw[1];
    const struck = new Set();
    for (let i = 0; i < hits; i++, at += IN_HIT) {
      const h = raw.subarray(at, at + IN_HIT);
      struck.add(h[0]);
      hit(h[0], h[1], h[2], h[3], h[4], h[5], !!h[6], !!h[7], h[8]);
    }
    const next = new Map();
    for (let i = 0; i < foes; i++, at += IN_FOE) {
      const [id, x, y, z, full, size] = raw.subarray(at, at + IN_FOE);
      const b = bars.get(id) ?? { lost: 1, since: 9 };
      b.since = struck.has(id) ? 0 : b.since + dt;
      // The part just knocked off stays lit for a moment, then drains.
      if (b.since > 0.18) b.lost += (full - b.lost) * Math.min(1, dt * 9);
      Object.assign(b, { x, y, z, full: Math.max(0, full), size });
      next.set(id, b);
    }
    bars = next;
  }

  const span = p => [0.5, 0.65, 0.9][p.tier];

  function quad(x, y, w, h, cell, [r, g, b], a) {
    if (used >= MAX_QUADS) return;
    quads.set([x, y, w, h, cell, r, g, b, a], used++ * QUAD);
  }

  /** Fills `quads` in screen units from -1 to 1 and returns how many there are. */
  function lay(cam, w, h) {
    used = 0;
    const px = h / innerHeight;
    const project = (x, y, z) => {
      const k = 1 / (cam[3] * x + cam[7] * y + cam[11] * z + cam[15]);
      return [(cam[0] * x + cam[4] * y + cam[8] * z + cam[12]) * k, (cam[1] * x + cam[5] * y + cam[9] * z + cam[13]) * k];
    };
    const sx = 2 / w, sy = 2 / h;
    for (const b of bars.values()) {
      if (b.full > 0.995) continue;
      const [x, y] = project(b.x, b.y, b.z);
      const bump = 1 + 0.9 * Math.max(0, 1 - b.since / 0.16);
      const wide = Math.max(30 * px, h * 0.072 * b.size), tall = Math.max(3.5 * px, h * 0.0075) * 1.8 * bump, edge = 1.5 * px;
      const part = (from, to, color) => {
        if (to - from > 0.002) quad(x + ((from + to) / 2 - 0.5) * wide * sx, y, (to - from) * wide * sx, tall * sy, SOLID, color, 1);
      };
      quad(x, y, (wide + edge * 2) * sx, (tall + edge * 2) * sy, SOLID, [0.03, 0.01, 0.015], 0.85);
      part(b.full, Math.max(b.full, b.lost), LOST);
      part(0, b.full, WHITE);
    }
    const base = Math.max(24 * px, h * 0.056);
    for (const p of pops) {
      const life = span(p), t = Math.max(0, p.age);
      const [x, y] = project(p.x, p.y, p.z);
      const pop = Math.max(0, 1 - t / 0.1);
      const grow = 1 + pop * pop * [0.25, 0.6, 1.1][p.tier];
      const tall = base * [0.58, 1, 1.6][p.tier] * grow;
      const rise = 1 - (1 - t / life) ** 3;
      const text = String(Math.max(1, Math.round(p.amount * SCALE)));
      const step = tall * 0.5;
      const alpha = Math.min(1, (life - t) / (life * 0.3)) * (p.tier ? 1 : 0.9);
      const cy = y + (base * (0.75 + p.up + rise * 1.1) + tall * 0.3) * sy;
      const cx = x + p.side * base * sx;
      const color = p.tier === 2 ? HERO[p.hero] : p.tier ? WHITE : GREY;
      for (let i = 0; i < text.length; i++) {
        quad(cx + (i - (text.length - 1) / 2) * step * sx, cy, tall * (CELL_W / CELL_H) * sx, tall * sy, Number(text[i]), color, alpha);
      }
    }
    return used;
  }

  return { quads, update, lay, clear() { pops = []; bars.clear(); } };
}
