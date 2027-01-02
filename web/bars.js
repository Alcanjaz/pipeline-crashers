// Enemy health bars, drawn over the finished picture in one draw call.

const QUAD = 8;
const MAX_QUADS = 24 * 3;
const FOE = 6;
const BACK = [0.03, 0.01, 0.015, 0.85], LEFT = [1, 1, 1, 1], LOST = [1, 0.7, 0.22, 1];

const vert = `#version 300 es
precision highp float;
layout(location=0) in vec4 iBox;
layout(location=1) in vec4 iTint;
flat out vec4 vTint;
void main() {
  vTint = iTint;
  gl_Position = vec4(iBox.xy + (vec2(gl_VertexID & 1, gl_VertexID >> 1) - 0.5) * iBox.zw, 0.0, 1.0);
}`;
const frag = `#version 300 es
precision highp float;
flat in vec4 vTint;
out vec4 color;
void main() { color = vTint; }`;

/** The WebGL half. */
export function createBarLayer(gl, program) {
  const prog = program(gl, vert, frag);
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, QUAD * 4, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  return {
    draw(bars, cam, w, h) {
      const count = bars.lay(cam, w, h);
      if (!count) return;
      gl.useProgram(prog.p);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, bars.quads.subarray(0, count * QUAD), gl.DYNAMIC_DRAW);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.disable(gl.BLEND);
    },
  };
}

/** The other half: follows each enemy's health and lays out this frame's bars. */
export function createBars() {
  const quads = new Float32Array(MAX_QUADS * QUAD);
  let bars = new Map();
  let used = 0;

  /** `raw` is what `pc_bars` in src/browser.blood wrote. */
  function update(raw, dt) {
    const next = new Map();
    for (let i = 0; i < raw[0]; i++) {
      const [id, x, y, z, left, size] = raw.subarray(1 + i * FOE, 1 + (i + 1) * FOE);
      const full = Math.max(0, left);
      const b = bars.get(id) ?? { full: 1, lost: 1, since: 9 };
      b.since = full < b.full ? 0 : b.since + dt;
      // The part just knocked off stays lit for a moment, then drains.
      if (b.since > 0.18) b.lost += (full - b.lost) * Math.min(1, dt * 9);
      next.set(id, Object.assign(b, { x, y, z, full, size }));
    }
    bars = next;
  }

  function quad(x, y, w, h, color) {
    if (used < MAX_QUADS) quads.set([x, y, w, h, ...color], used++ * QUAD);
  }

  /** Fills `quads` in screen units from -1 to 1 and returns how many there are. */
  function lay(cam, w, h) {
    used = 0;
    const px = h / innerHeight, sx = 2 / w, sy = 2 / h, edge = 1.5 * px;
    for (const b of bars.values()) {
      if (b.full > 0.995) continue;
      const deep = cam[3] * b.x + cam[7] * b.y + cam[11] * b.z + cam[15];
      if (deep < 0.5) continue;
      const k = 1 / deep;
      const x = (cam[0] * b.x + cam[4] * b.y + cam[8] * b.z + cam[12]) * k;
      const y = (cam[1] * b.x + cam[5] * b.y + cam[9] * b.z + cam[13]) * k;
      const bump = 1 + 0.9 * Math.max(0, 1 - b.since / 0.16);
      const wide = Math.max(30 * px, h * 0.072 * b.size), tall = Math.max(6.3 * px, h * 0.0135) * bump;
      const part = (from, to, color) => {
        if (to - from > 0.002) quad(x + ((from + to) / 2 - 0.5) * wide * sx, y, (to - from) * wide * sx, tall * sy, color);
      };
      quad(x, y, (wide + edge * 2) * sx, (tall + edge * 2) * sy, BACK);
      part(b.full, b.lost, LOST);
      part(0, b.full, LEFT);
    }
    return used;
  }

  return { quads, update, lay };
}
