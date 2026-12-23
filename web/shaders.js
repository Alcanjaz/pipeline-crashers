// GLSL for the game. Colours are linear until the last pass, which writes sRGB.

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

// Matches the vertex and instance layouts written by src/mesh.blood and src/scene.blood.
const INPUTS = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
layout(location=3) in float aFinish;
layout(location=4) in vec3 iX;
layout(location=5) in vec3 iY;
layout(location=6) in vec3 iZ;
layout(location=7) in vec3 iPos;
layout(location=8) in vec4 iTint;
uniform mat4 uClip;
uniform float uTime, uCorruption, uGlitch;
float hash1(float n) { return fract(sin(n * 91.7) * 437.55); }
vec3 place(vec3 p) {
  vec3 w = iX * p.x + iY * p.y + iZ * p.z + iPos;
  if (uGlitch > 0.0) {
    // Errors tear sideways in slices, a few times a second.
    float slice = floor(w.y * 7.0), beat = mod(floor(uTime * 9.0), 512.0);
    w.x += step(0.72, hash1(slice + beat * 3.1)) * (hash1(slice * 1.7 + beat) - 0.5) * (0.25 + uCorruption * 0.55) * uGlitch;
  }
  return w;
}
// Right for scaled parts too, as long as the axes stay perpendicular.
vec3 turn(vec3 n) {
  return normalize(iX * (n.x / max(dot(iX, iX), 1e-8)) + iY * (n.y / max(dot(iY, iY), 1e-8)) + iZ * (n.z / max(dot(iZ, iZ), 1e-8)));
}
`;

export const solidVert = HEAD + INPUTS + `
out vec3 vWorld, vNormal, vColor;
flat out float vFinish, vExtra;
void main() {
  vWorld = place(aPos);
  vNormal = turn(aNormal);
  vColor = aColor * iTint.rgb;
  vFinish = aFinish;
  vExtra = iTint.a;
  gl_Position = uClip * vec4(vWorld, 1.0);
}`;

export const solidFrag = HEAD + `
in vec3 vWorld, vNormal, vColor;
flat in float vFinish, vExtra;
uniform vec3 uEye, uHeroPos, uHeroColor, uBlastPos, uBlastColor;
uniform float uCorruption, uFlicker, uRim, uChunk;
out vec4 color;
const vec3 KEY_DIR = normalize(vec3(-5.0, 11.0, 6.0));
// Three hard steps of light, like inked comics.
float steps3(float d) { return d < -0.3333 ? 0.275 : d < 0.3333 ? 0.588 : 0.922; }
vec3 lamp(vec3 n, vec3 at, vec3 tint, float range, float decay) {
  vec3 to = at - vWorld;
  float d = max(length(to), 0.35);
  float edge = clamp(1.0 - pow(d / range, 4.0), 0.0, 1.0);
  return tint * steps3(dot(n, to / d)) * pow(d, -decay) * edge * edge;
}
void main() {
  if (vFinish > 0.0) { color = vec4(mix(vColor * vFinish, vec3(1.6), uChunk > 0.5 ? 0.0 : vExtra), 1.0); return; }
  if (uChunk > 0.5 && vExtra > 0.0) { color = vec4(vColor * vExtra, 1.0); return; }
  vec3 n = normalize(vNormal);
  vec3 light = mix(vec3(0.0009, 0.0002, 0.0004), vec3(0.3, 0.032, 0.032), n.y * 0.5 + 0.5);
  light += steps3(dot(n, KEY_DIR)) * vec3(0.62, 0.468, 0.434) * uFlicker;
  light += lamp(n, vec3(3.2, 2.0, -3.6), vec3(1.0, 0.0048, 0.0144) * (4.0 + 20.0 * uCorruption) * uFlicker, 14.0, 1.6);
  light += lamp(n, vec3(6.8, 2.4, 2.5), vec3(1.0, 0.008, 0.02) * 9.0, 12.0, 1.7);
  // The hero carries this lamp for the room; up close it would burn out their own head.
  light += lamp(n, uHeroPos, uHeroColor * (uRim > 0.5 ? 0.5 : 2.6), 5.0, 1.4);
  light += lamp(n, uBlastPos, uBlastColor, 9.0, 1.6);
  vec3 lit = vColor * light * 0.3183;
  if (uRim > 0.5) {
    float edge = 1.0 - abs(dot(n, normalize(uEye - vWorld)));
    lit = lit * 1.05 + vColor * 0.2 + smoothstep(0.62, 0.82, edge) * 0.4;
  }
  color = vec4(uChunk > 0.5 ? lit : mix(lit, vec3(1.6), vExtra), 1.0);
}`;

// The ink line: the same shape grown along its normals and drawn inside out.
export const hullVert = HEAD + INPUTS + `
uniform float uWidth;
void main() {
  vec4 p = uClip * vec4(place(aPos) + turn(aNormal) * uWidth, 1.0);
  gl_Position = aFinish == 0.0 ? p : vec4(0.0, 0.0, -2.0, 1.0);
}`;
export const hullFrag = HEAD + `
uniform vec3 uInk;
out vec4 color;
void main() { color = vec4(uInk, 1.0); }`;

// Flat colour. uSoft 1 fades from the middle of a square to its edge, 2 fades along a cone.
export const flatVert = HEAD + INPUTS + `
out vec2 vAt;
out float vAlong;
out vec4 vTint;
void main() {
  vAt = aPos.xy * 2.0;
  vAlong = aPos.z;
  vTint = vec4(aColor * iTint.rgb, iTint.a);
  gl_Position = uClip * vec4(place(aPos), 1.0);
}`;
export const flatFrag = HEAD + `
in vec2 vAt;
in float vAlong;
in vec4 vTint;
uniform float uSoft;
out vec4 color;
void main() {
  float k = 1.0;
  if (uSoft > 1.5) {
    k = max(0.0, 1.0 - vAlong);
    k = k * k * 2.2;
  } else if (uSoft > 0.5) {
    k = max(0.0, 1.0 - length(vAt));
    k = k * k * (1.5 - 0.5 * k);
  }
  color = vec4(vTint.rgb * k, 1.0);
}`;
export const shadeFrag = HEAD + `
in vec2 vAt;
in vec4 vTint;
out vec4 color;
void main() {
  float fade = max(0.0, 1.0 - length(vAt));
  color = vec4(0.0, 0.0, 0.0, min(1.0, fade * 1.7) * vTint.a);
}`;
export const screenFrag = HEAD + `
in vec2 vAt;
in vec4 vTint;
uniform sampler2D uImage;
out vec4 color;
void main() { color = vec4(texture(uImage, vAt * 0.5 + 0.5).rgb * vTint.rgb * 1.1, 1.0); }`;

export const quadVert = HEAD + `
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Keeps only what is brighter than the screen can show. */
export const brightFrag = HEAD + `
in vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uTexel;
out vec4 color;
vec3 pick(vec2 o) { return min(texture(uImage, vUv + o * uTexel).rgb, vec3(6.0)); }
void main() {
  vec3 c = (pick(vec2(-1, -1)) + pick(vec2(1, -1)) + pick(vec2(-1, 1)) + pick(vec2(1, 1))) * 0.25;
  float top = max(c.r, max(c.g, c.b));
  color = vec4(c * smoothstep(0.85, 1.25, top), 1.0);
}`;
export const blurFrag = HEAD + `
in vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uTexel;
out vec4 color;
void main() {
  color = texture(uImage, vUv) * 0.227
    + (texture(uImage, vUv + uTexel * 1.3846) + texture(uImage, vUv - uTexel * 1.3846)) * 0.3162
    + (texture(uImage, vUv + uTexel * 3.2308) + texture(uImage, vUv - uTexel * 3.2308)) * 0.0703;
}`;

/** The broken-signal look: tearing, colour fringes, dripping light, dots in the darks. */
export const postFrag = HEAD + `
in vec2 vUv;
uniform sampler2D uImage, uBright, uGlow;
uniform vec2 uSize;
uniform float uTime, uCorruption, uPulse, uCalm;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
void main() {
  vec2 p = vUv;
  float beat = mod(floor(uTime * 10.0), 1024.0), band = floor(p.y * 42.0);
  if (uCalm < 0.5 && hash(vec2(band, beat)) > 1.0 - uCorruption * uCorruption * (0.02 + 0.22 * uPulse))
    p.x += (hash(vec2(band, beat + 3.0)) - 0.5) * 0.04 * uCorruption;
  vec2 d = p - 0.5;
  float r2 = dot(d, d);
  vec2 split = d * r2 * (0.008 + 0.012 * uCorruption + 0.045 * uPulse);
  vec3 c = vec3(texture(uImage, p + split).r, texture(uImage, p).g, texture(uImage, p - split).b);
  float column = floor(p.x * uSize.x / uSize.y * 190.0);
  float drip = hash(vec2(column, mod(floor(uTime * 3.0), 1024.0)));
  if (drip > 1.0 - uCorruption * 0.3) {
    vec3 run = vec3(0.0);
    for (int i = 1; i < 7; i++) {
      float f = float(i);
      vec3 q = texture(uBright, vec2(p.x, p.y + f * 0.022 * (0.4 + drip * drip))).rgb;
      float top = max(q.r, max(q.g, q.b));
      // Only red light drips, so the heroes stay clean.
      float red = (q.r - max(q.g, q.b)) / max(top, 0.001);
      run = max(run, q * smoothstep(0.45, 0.85, red) * (1.0 - f / 7.0));
    }
    c += run * 0.5 * uCorruption;
  }
  c += texture(uGlow, p).rgb * 0.45;
  float l = dot(c, vec3(0.3, 0.6, 0.1));
  vec2 cell = mat2(0.8, -0.6, 0.6, 0.8) * (vUv * uSize) / (uSize.y / 135.0);
  c *= 1.0 - 0.3 * smoothstep(0.16, 0.02, l) * smoothstep(0.36, 0.26, length(fract(cell) - 0.5));
  c = clamp(c * (1.0 - 1.05 * r2), 0.0, 1.0);
  color = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0);
}`;
