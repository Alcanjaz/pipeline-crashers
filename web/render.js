// Draws the frame that Blood describes: every model lives in one buffer, every frame is one
// list of instances, and each model is a single instanced draw call.
import * as glsl from './shaders.js';
import { createBarLayer } from './bars.js';
import { LOOK as look, paintGlyphs, paintSigns, paintTitle } from './looks.js';

const VERTEX_FLOATS = 10;
const INSTANCE_FLOATS = 16;

// Model numbers, in the order of `Model` in src/models.blood.
const ARENA = 0, MITE = 1, SMELL = 3, LIN_BODY = 4, LOOKER_GEM = 14, CUBE = 15, CHUNK = 16, STREAK = 17;
const RING = 18, ARC = 19, CONE = 20, ROD = 21, POOL = 22, SHADE = 23, SCREEN = 24, LIN_LEG = 25, HALO = 29, CLAW = 30, FIST = 32;
const CITY = 33, GATE = 34, MAST = 40;

// Light caught on each figure's edge.
const ERROR_EDGE = [2.6, 0.03, 0.08];
const SMELL_EDGE = [0.4, 1.5, 0.04];
const NO_EDGE = [0, 0, 0];

function program(gl, vert, frag) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    const logs = gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n');
    throw new Error(`Shader failed: ${gl.getProgramInfoLog(p)}\n${logs}`);
  }
  const at = {};
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(p, i).name;
    at[name] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

/** The first bright-colour format this GPU can draw to with smoothing, or plain 8-bit. */
function pickFormat(gl) {
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  const formats = [
    [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV],
    [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
    [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
  ];
  const fb = gl.createFramebuffer();
  const tex = gl.createTexture();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  let found = formats[2];
  for (const f of formats) {
    gl.texImage2D(gl.TEXTURE_2D, 0, f[0], 4, 4, 0, f[1], f[2], null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) { found = f; break; }
  }
  while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost()) { /* clear refused formats */ }
  gl.deleteFramebuffer(fb);
  gl.deleteTexture(tex);
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, found[0], gl.SAMPLES);
  return { internal: found[0], format: found[1], type: found[2], samples: Math.min(4, samples?.[0] ?? 0) };
}

/** `models` holds `verts`, `tris` and, per model, its first index and index count. */
export function createRenderer(canvas, models) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This browser has no WebGL2.');
  const format = pickFormat(gl);

  const solid = program(gl, glsl.solidVert, glsl.solidFrag);
  const mirror = program(gl, glsl.mirrorVert, glsl.mirrorFrag);
  const flat = program(gl, glsl.flatVert, glsl.flatFrag);
  const shade = program(gl, glsl.flatVert, glsl.shadeFrag);
  const screen = program(gl, glsl.flatVert, glsl.screenFrag);
  const bright = program(gl, glsl.quadVert, glsl.brightFrag);
  const blur = program(gl, glsl.quadVert, glsl.blurFrag);
  const post = program(gl, glsl.quadVert, glsl.postFrag);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, models.verts, gl.STATIC_DRAW);
  for (const [i, size, offset] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, VERTEX_FLOATS * 4, offset * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, models.tris, gl.STATIC_DRAW);
  const instanceBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  for (let i = 4; i < 9; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  const emptyVao = gl.createVertexArray();
  const barLayer = createBarLayer(gl, program);

  const sign = document.createElement('canvas');
  sign.width = 512;
  sign.height = 300;
  const signTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, signTexture);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  let signText = '';

  const neonSigns = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, neonSigns);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, paintSigns());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const glyphs = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glyphs);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paintGlyphs());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const titleSign = gl.createTexture();
  /** Needs the title's font, so it is painted once that has loaded. */
  function setTitle() {
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, titleSign);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paintTitle());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Anything bound while resizing would take the title's place.
    gl.activeTexture(gl.TEXTURE0);
  }
  setTitle();

  let size = null;
  const target = (w, h) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format.internal, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
  };
  const buffer = (internal, w, h, point) => {
    const rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, format.samples, internal, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, rb);
    return rb;
  };

  function resize(w, h) {
    if (size && size.w === w && size.h === h) return;
    if (size) {
      for (const t of size.targets) t.free();
      for (const b of size.buffers) gl.deleteRenderbuffer(b);
      gl.deleteFramebuffer(size.fb);
    }
    canvas.width = w;
    canvas.height = h;
    const small = n => Math.max(2, Math.round(n));
    const image = target(w, h);
    const quarter = target(small(w / 4), small(h / 4));
    const a = target(small(w / 8), small(h / 8));
    const b = target(small(w / 8), small(h / 8));
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const buffers = [buffer(format.internal, w, h, gl.COLOR_ATTACHMENT0), buffer(gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_ATTACHMENT)];
    // The floor's mirror image, at half size.
    const floor = target(small(w / 2), small(h / 2));
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, floor.w, floor.h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    buffers.push(depth);
    size = { w, h, fb, buffers, image, quarter, a, b, floor, targets: [image, quarter, a, b, floor] };
  }

  let ranges = null;
  // How strong the light on the heroes' edges is. Full strength is for seeing them from far away.
  let edge = 1;
  let calls = 0;
  function draw(first, last = first) {
    for (let m = first; m <= last; m++) {
      const count = ranges[m * 2 + 1];
      if (!count) continue;
      const base = ranges[m * 2] * INSTANCE_FLOATS * 4;
      for (let i = 0; i < 5; i++) gl.vertexAttribPointer(4 + i, i === 4 ? 4 : 3, gl.FLOAT, false, INSTANCE_FLOATS * 4, base + i * 12);
      gl.drawElementsInstanced(gl.TRIANGLES, models.counts[m], gl.UNSIGNED_INT, models.firsts[m] * 4, count);
      calls++;
    }
  }

  function use(prog, cam) {
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(prog.at.uClip, false, cam.subarray(0, 16));
    gl.uniform1f(prog.at.uTime, cam[27]);
    gl.uniform1f(prog.at.uCorruption, cam[19]);
    gl.uniform1f(prog.at.uSymbols, 0);
    gl.uniform1f(prog.at.uFlip, 1);
  }

  /** Everything solid. The floor's mirror image uses the same list, upside down. */
  function solids(prog, cam, flip) {
    const at = prog.at;
    use(prog, cam);
    gl.uniform1f(at.uFlip, flip);
    gl.uniform3f(at.uEye, cam[16], cam[17], cam[18]);
    gl.uniform3f(at.uHeroPos, cam[20], cam[21], cam[22]);
    gl.uniform3f(at.uHeroColor, cam[24] * look.heroLight, cam[25] * look.heroLight, cam[26] * look.heroLight);
    gl.uniform3f(at.uBlastPos, cam[28], cam[29], cam[30]);
    gl.uniform3f(at.uBlastColor, cam[31] * cam[32], cam[31] * cam[33], cam[31] * cam[34]);
    gl.uniform1f(at.uFlicker, cam[35]);
    for (const [name, value] of [['uSky', look.sky], ['uGround', look.ground], ['uKey', look.key_], ['uEnvTop', look.envTop], ['uEnvLeft', look.envLeft], ['uEnvRight', look.envRight], ['uFog', look.fog]]) gl.uniform3fv(at[name], value);
    gl.uniform3fv(at['uLampPos[0]'], look.lamps.flatMap(l => l.slice(0, 3)));
    gl.uniform3fv(at['uLampColor[0]'], look.lamps.flatMap(l => l.slice(3)));
    gl.uniform1f(at.uFogDensity, look.fogDensity);
    gl.uniform1f(at.uFogFrom, look.fogFrom);
    gl.uniform1f(at.uFogDown, look.fogDown);
    gl.uniform1f(at.uCity, look.city);
    gl.uniform2f(at.uTurn, Math.sin(cam[23]), Math.cos(cam[23]));
    gl.uniform4f(at.uBreach, cam[36], cam[37], cam[38], cam[39]);
    gl.uniform1f(at.uRain, look.rain);
    gl.uniform1f(at.uWet, look.wet);
    gl.uniform2f(at.uSize, size.w, size.h);
    gl.uniform1i(at.uMirror, 3);
    gl.uniform1i(at.uGlyphs, 5);

    // Nearest things first, so hidden floor and wall pixels are never shaded.
    gl.uniform1f(at.uRim, 1);
    gl.uniform1f(at.uChunk, 0);
    gl.uniform3f(at.uEdge, ...[24, 25, 26].map(i => (0.35 + cam[i] * look.heroEdge) * edge));
    draw(LIN_BODY, LOOKER_GEM);
    draw(LIN_LEG, HALO);
    gl.uniform1f(at.uRim, 0);
    gl.uniform1f(at.uSymbols, 1);
    gl.uniform3fv(at.uEdge, ERROR_EDGE);
    draw(MITE, SMELL - 1);
    draw(CLAW, FIST);
    gl.uniform3fv(at.uEdge, SMELL_EDGE);
    draw(SMELL);
    gl.uniform3fv(at.uEdge, NO_EDGE);
    gl.uniform1f(at.uSymbols, 0);
    gl.uniform1f(at.uChunk, 1);
    draw(CHUNK);
    gl.uniform1f(at.uChunk, 0);
    // The floor blocks are too low to show in the mirror.
    if (flip > 0) draw(CUBE);
    draw(GATE, MAST);
    draw(ARENA);
    draw(CITY);
  }

  function screens(cam, flip) {
    use(screen, cam);
    gl.uniform1f(screen.at.uFlip, flip);
    gl.uniform1i(screen.at.uImage, 0);
    gl.uniform1i(screen.at.uSigns, 4);
    gl.uniform1i(screen.at.uGlyphs, 5);
    gl.uniform1i(screen.at.uTitle, 6);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, signTexture);
    draw(SCREEN);
  }

  function mirrorPass(cam) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, size.floor.fb);
    gl.viewport(0, 0, size.floor.w, size.floor.h);
    gl.clearColor(...look.fog, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.cullFace(gl.FRONT);
    solids(mirror, cam, -1);
    gl.cullFace(gl.BACK);
    gl.disable(gl.CULL_FACE);
    use(flat, cam);
    gl.uniform1f(flat.at.uFlip, -1);
    gl.uniform1f(flat.at.uSoft, 0);
    draw(STREAK);
    screens(cam, -1);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    use(flat, cam);
    gl.uniform1f(flat.at.uFlip, -1);
    gl.uniform1f(flat.at.uSoft, 0);
    draw(ARC);
    draw(ROD);
    gl.uniform1f(flat.at.uSoft, 2);
    draw(CONE);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
  }

  function pass(prog, to, image, dx, dy) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.viewport(0, 0, to.w, to.h);
    gl.useProgram(prog.p);
    gl.bindTexture(gl.TEXTURE_2D, image.tex);
    gl.uniform2f(prog.at.uTexel, dx / image.w, dy / image.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Repaints the wall screen only when its words change. */
  function setSign(title, lines, hot) {
    const text = title + lines.join();
    if (text === signText) return;
    signText = text;
    const c = sign.getContext('2d');
    c.fillStyle = hot ? '#1d0206' : '#04140f';
    c.fillRect(0, 0, 512, 300);
    c.fillStyle = hot ? '#ff4355' : '#7dffc4';
    c.font = '700 46px ui-monospace,Menlo,monospace';
    c.fillText(title, 34, 74);
    c.font = '600 27px ui-monospace,Menlo,monospace';
    lines.forEach((l, i) => c.fillText(l, 34, 130 + i * 42));
    c.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < 300; y += 5) c.fillRect(0, y, 512, 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, signTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, sign);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  /** `cam` is the camera array described in src/scene.blood. */
  function render(instances, frameRanges, cam, calm, bars) {
    if (gl.isContextLost() || !size) return;
    ranges = frameRanges;
    calls = 0;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
    // A fresh buffer each frame, so the phone never waits for the last frame to finish with it.
    gl.bufferData(gl.ARRAY_BUFFER, instances, gl.DYNAMIC_DRAW);

    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, glyphs);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, neonSigns);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    mirrorPass(cam);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, size.floor.tex);
    gl.activeTexture(gl.TEXTURE0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, size.fb);
    gl.viewport(0, 0, size.w, size.h);
    gl.clearColor(...look.fog, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    solids(solid, cam, 1);

    use(flat, cam);
    gl.uniform1f(flat.at.uSoft, 0);
    draw(STREAK);
    gl.disable(gl.CULL_FACE);
    screens(cam, 1);

    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    use(shade, cam);
    draw(SHADE);
    gl.blendFunc(gl.ONE, gl.ONE);
    use(flat, cam);
    gl.uniform1f(flat.at.uSoft, 1);
    draw(POOL);
    gl.uniform1f(flat.at.uSoft, 0);
    draw(RING, ARC);
    draw(ROD);
    gl.uniform1f(flat.at.uSoft, 2);
    draw(CONE);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, size.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, size.image.fb);
    gl.blitFramebuffer(0, 0, size.w, size.h, 0, 0, size.w, size.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);

    gl.bindVertexArray(emptyVao);
    pass(bright, size.quarter, size.image, 1, 1);
    pass(blur, size.a, size.quarter, 1.5, 0);
    pass(blur, size.b, size.a, 0, 1);
    pass(blur, size.a, size.b, 2.2, 0);
    pass(blur, size.b, size.a, 0, 2.2);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, size.w, size.h);
    gl.useProgram(post.p);
    for (const [unit, t, name] of [[2, size.b, 'uGlow'], [1, size.quarter, 'uBright'], [0, size.image, 'uImage']]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.uniform1i(post.at[name], unit);
    }
    gl.uniform2f(post.at.uSize, size.w, size.h);
    gl.uniform1f(post.at.uTime, cam[27]);
    gl.uniform1f(post.at.uCorruption, cam[19] * (calm ? 0.3 : 1));
    gl.uniform1f(post.at.uCalm, calm ? 1 : 0);
    gl.uniform1f(post.at.uBloom, look.bloom);
    gl.uniform1i(post.at.uGlyphs, 5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Drawn after the glitch pass, so the bars are never torn.
    barLayer.draw(bars, cam, size.w, size.h);
    calls++;
  }

  return { gl, format, resize, render, setSign, setTitle, set edge(k) { edge = k; }, get calls() { return calls; } };
}
