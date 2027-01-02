// GLSL for the game. Colours are linear until the last pass, which writes sRGB.

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const GLYPH = `
// One character from the picture made by paintGlyphs in web/looks.js. at counts cells, up is up.
uniform sampler2D uGlyphs;
float glyph(float code, vec2 at, vec2 dx, vec2 dy) {
  vec2 cell = vec2(1.0 / 16.0, 1.0 / 6.0), f = fract(at);
  code = clamp(floor(code), 1.0, 94.0);
  return textureGrad(uGlyphs, (vec2(mod(code, 16.0), floor(code / 16.0)) + vec2(f.x, 1.0 - f.y)) * cell, dx * cell, dy * cell).r;
}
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
uniform float uTime, uCorruption, uFlip;
vec3 place(vec3 p) { return iX * p.x + iY * p.y + iZ * p.z + iPos; }
// The mirror pass draws the world upside down, as wet floor shows it.
vec4 project(vec3 w) { return uClip * vec4(w.x, w.y * uFlip, w.z, 1.0); }
// Right for scaled parts too, as long as the axes stay perpendicular.
vec3 turn(vec3 n) {
  return normalize(iX * (n.x / max(dot(iX, iX), 1e-8)) + iY * (n.y / max(dot(iY, iY), 1e-8)) + iZ * (n.z / max(dot(iZ, iZ), 1e-8)));
}
`;

const solidVertBody = INPUTS + `
out vec3 vWorld, vNormal, vColor;
flat out float vFinish, vExtra;
void main() {
  vWorld = place(aPos);
  vNormal = turn(aNormal);
  vColor = aColor * iTint.rgb;
  vFinish = aFinish;
  vExtra = iTint.a;
  gl_Position = project(vWorld);
  #ifdef MIRROR
  // The floor can't mirror itself.
  if (aFinish == -3.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
  #endif
}`;

// Finishes, from src/mesh.blood: above 0 glows, 0 painted, -1 matte, -2 bare metal, -3 wet floor,
// -4 tower with windows, -4.25 tower with a scrolling log.
const solidFragBody = GLYPH + `
in vec3 vWorld, vNormal, vColor;
flat in float vFinish, vExtra;
uniform vec3 uEye, uHeroPos, uHeroColor, uBlastPos, uBlastColor, uEdge;
uniform float uCorruption, uFlicker, uRim, uChunk, uTime, uSymbols;
uniform vec3 uSky, uGround, uKey, uEnvTop, uEnvLeft, uEnvRight, uFog;
uniform vec3 uLampPos[3], uLampColor[3];
uniform float uFogDensity, uFogFrom, uFogDown, uCity, uWet, uRain;
// Where the red lamp of the breach hangs and its power, and which way the camera is turned (sine, cosine).
uniform vec4 uBreach;
uniform vec2 uTurn;
uniform sampler2D uMirror;
uniform vec2 uSize;
out vec4 color;
// An error about to strike glows amber, so white always means it was hit.
vec3 flash() { return vExtra < 0.0 ? vec3(2.6, 0.95, 0.05) : vec3(1.6); }
// A direction on the map as the camera sees it, and back. The light turns with the camera, so a hero is lit alike from every side.
vec3 seen(vec3 d) { return vec3(d.x * uTurn.y - d.z * uTurn.x, d.y, d.z * uTurn.y + d.x * uTurn.x); }
vec3 keyDir() { vec3 d = normalize(vec3(-5.0, 11.0, 6.0)); return vec3(d.x * uTurn.y + d.z * uTurn.x, d.y, d.z * uTurn.y - d.x * uTurn.x); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 diffuse, shine;
void lamp(vec3 n, vec3 v, vec3 at, vec3 tint, float range, float decay, float tight) {
  vec3 to = at - vWorld;
  float d = max(length(to), 0.35);
  vec3 l = to / d;
  float edge = clamp(1.0 - pow(d / range, 4.0), 0.0, 1.0);
  vec3 power = tint * pow(d, -decay) * edge * edge;
  diffuse += power * max(0.0, (dot(n, l) + 0.25) * 0.8);
  shine += power * pow(max(0.0, dot(n, normalize(l + v))), tight) * tight * 0.02;
}
// What bare metal sees around it: a light strip above, one colour on each side.
vec3 around(vec3 d) {
  d = seen(d);
  vec3 c = mix(uGround, uSky, d.y * 0.5 + 0.5);
  c += uEnvTop * smoothstep(0.5, 0.62, d.y) * smoothstep(0.92, 0.8, d.y);
  c += uEnvLeft * smoothstep(0.35, 0.8, -d.x) * smoothstep(-0.25, 0.1, d.y);
  c += uEnvRight * smoothstep(0.35, 0.8, d.x) * smoothstep(-0.25, 0.1, d.y);
  return c;
}
vec3 fogged(vec3 c) {
  if (uFogDensity == 0.0) return c;
  float deep = max(0.0, distance(uEye, vWorld) - uFogFrom) + max(0.0, -vWorld.y) * uFogDown;
  return mix(uFog * (1.0 + 0.08 * max(0.0, -vWorld.y)), c, exp(-deep * uFogDensity));
}
// A place on a tower's wall, left to right as seen from outside. uCity makes what is on it bigger.
vec2 wall(vec3 n) { return vec2(abs(n.z) > 0.5 ? vWorld.x * sign(n.z) : 31.0 - vWorld.z * sign(n.x), vWorld.y) / uCity; }
vec3 windows(vec3 n) {
  vec3 c = vColor * (uSky * 2.0 + 0.05);
  if (abs(n.y) > 0.5) return c;
  vec2 at = wall(n) / vec2(0.34, 0.46);
  vec2 cell = floor(at), f = fract(at);
  float pick = hash(cell + floor(vWorld.z * 0.2)), floorLit = hash(vec2(cell.y, floor(at.x / 9.0)));
  if (pick > 0.42 + 0.4 * floorLit) {
    float shape = step(0.16, f.x) * step(f.x, 0.84) * step(0.25, f.y) * step(f.y, 0.8);
    float tone = hash(cell.yx + 7.0);
    vec3 tint = 0.5 * (tone < 0.6 ? vec3(0.62, 0.03, 0.035) : tone < 0.88 ? vec3(0.8, 0.2, 0.07) : vec3(0.95, 0.6, 0.42));
    c += tint * shape * (0.18 + 0.75 * hash(cell + 3.0));
  }
  return c;
}
// A build log scrolling up the wall.
vec3 logs(vec3 n) {
  vec3 c = vColor * (uSky * 2.0 + 0.05);
  vec2 flatAt = wall(n) / vec2(0.21, 0.36);
  vec2 dx = dFdx(flatAt), dy = dFdy(flatAt);
  if (abs(n.y) > 0.5) return c;
  vec2 at = flatAt - vec2(0.0, uTime * 0.7);
  vec2 cell = floor(at);
  float width = floor(4.0 + 12.0 * hash(vec2(cell.y, 3.0)));
  float word = hash(vec2(floor(cell.x / 4.0), cell.y));
  if (mod(cell.x, 16.0) > width || word < 0.2) return c;
  float mark = glyph(hash(cell) * 94.0, at, dx, dy);
  // One line in eight is an error.
  vec3 tint = hash(vec2(cell.y, 9.0)) > 0.87 ? vec3(1.3, 0.06, 0.07) : vec3(0.42, 0.1, 0.075);
  return c + tint * mark;
}
void main() {
  #ifdef MIRROR
  if (vWorld.y < 0.0) discard;
  #endif
  if (vFinish > 0.0) { color = vec4(fogged(mix(vColor * vFinish, flash(), uChunk > 0.5 ? 0.0 : abs(vExtra))), 1.0); return; }
  if (uChunk > 0.5 && vExtra > 0.0) { color = vec4(vColor * vExtra, 1.0); return; }
  vec3 n = normalize(vNormal);
  if (vFinish < -4.1) { color = vec4(fogged(logs(n)), 1.0); return; }
  if (vFinish < -3.5) { color = vec4(fogged(windows(n)), 1.0); return; }
  bool ground = vFinish < -2.5;
  float metal = ground ? 0.0 : vFinish < -1.5 ? 1.0 : vFinish < -0.5 ? 0.0 : 0.3;
  float tight = metal > 0.5 ? 50.0 : metal > 0.1 ? 30.0 : 8.0;
  vec3 v = normalize(uEye - vWorld);
  float puddle = 0.0;
  vec2 bump = vec2(0.0);
  if (ground && n.y > 0.9) {
    puddle = smoothstep(0.42, 0.6, noise(vWorld.xz * 0.55 + 3.0) * 0.7 + noise(vWorld.xz * 1.9) * 0.3);
    bump = (vec2(noise(vWorld.xz * 7.0), noise(vWorld.xz * 7.0 + 31.0)) - 0.5) * mix(1.0, 0.12, puddle);
    if (uRain > 0.5) {
      // One raindrop ring per patch of floor.
      vec2 at = vWorld.xz * 1.6, cell = floor(at);
      float beat = uTime * 1.3 + hash(cell) * 9.0, age = fract(beat);
      vec2 off = fract(at) - 0.3 - 0.4 * vec2(hash(cell + mod(floor(beat), 97.0)), hash(cell + 5.0 + mod(floor(beat), 97.0)));
      float far = length(off);
      bump += off / max(far, 0.01) * sin((far - age * 0.45) * 60.0) * smoothstep(0.07, 0.0, abs(far - age * 0.45)) * (1.0 - age) * 0.8;
    }
    n = normalize(n + vec3(bump.x, 0.0, bump.y) * 0.25);
    tight = mix(14.0, 60.0, puddle);
  }
  vec3 key = keyDir();
  diffuse = mix(uGround, uSky, n.y * 0.5 + 0.5) * 3.0 + uKey * max(0.0, (dot(n, key) + 0.2) * 0.8) * uFlicker;
  shine = uKey * pow(max(0.0, dot(n, normalize(key + v))), tight) * 1.2;
  lamp(n, v, uBreach.xyz, vec3(1.0, 0.0048, 0.0144) * uBreach.w * uFlicker, 14.0, 1.6, tight);
  for (int i = 0; i < 3; i++) lamp(n, v, uLampPos[i], uLampColor[i], 13.0, 1.5, tight);
  // The hero carries this lamp for the room; up close it would burn out their own head.
  lamp(n, v, uHeroPos, uHeroColor * (uRim > 0.5 ? 0.25 : 1.0), 5.0, 1.4, tight);
  lamp(n, v, uBlastPos, uBlastColor, 9.0, 1.6, tight);
  if (ground) {
    vec3 lit = vColor * diffuse * 0.3183 * mix(1.0, 0.45, puddle);
    #ifndef MIRROR
    if (vNormal.y > 0.9) {
      vec2 at = gl_FragCoord.xy / uSize + bump * vec2(0.03, 0.05);
      // Rough floor smears its mirror image towards the viewer, puddles keep it sharp.
      float smear = mix(0.05, 0.004, puddle);
      vec3 m = vec3(0.0);
      for (int i = 0; i < 6; i++) m += min(texture(uMirror, at + vec2(0.0, (float(i) - 1.5 + bump.x) * smear * 0.6)).rgb, vec3(2.5));
      lit += m / 6.0 * mix(0.28, 0.85, puddle) * uWet;
    }
    #endif
    color = vec4(lit + shine * mix(0.05, 0.22, puddle), 1.0);
    return;
  }
  float facing = max(0.0, dot(n, v));
  vec3 mirrorTint = mix(vec3(0.05), vColor, metal);
  mirrorTint += (1.0 - mirrorTint) * pow(1.0 - facing, 5.0) * (vFinish < -0.5 && metal < 0.5 ? 0.1 : 0.6);
  vec3 lit = vColor * diffuse * 0.3183 * (1.0 - 0.7 * metal) + mirrorTint * (shine + around(reflect(-v, n)) * (0.4 + metal));
  // Light catching the edge keeps every figure off the background, in place of an ink line.
  float edge = 1.0 - abs(dot(n, v));
  lit += uEdge * edge * edge * edge;
  if (uRim > 0.5) lit += vColor * 0.12;
  if (uSymbols > 0.0) {
    // Errors are made of text: symbols flicker across them, a few slices at a time.
    vec2 at = vWorld.xy / vec2(0.15, 0.25), cell = floor(at);
    float beat = mod(floor(uTime * 5.0), 512.0);
    float on = step(0.45, hash(vec2(cell.y, beat))) * step(0.35, hash(cell + beat * 0.7));
    lit += uEdge * 0.7 * on * glyph(hash(cell + beat) * 94.0, at, dFdx(at), dFdy(at));
  }
  color = vec4(fogged(uChunk > 0.5 ? lit : mix(lit, flash(), abs(vExtra))), 1.0);
}`;
export const solidVert = HEAD + solidVertBody;
export const solidFrag = HEAD + solidFragBody;
export const mirrorVert = HEAD + '#define MIRROR\n' + solidVertBody;
export const mirrorFrag = HEAD + '#define MIRROR\n' + solidFragBody;

// Flat colour. uSoft 1 fades from the middle of a square to its edge, 2 fades along a cone.
export const flatVert = HEAD + INPUTS + `
out vec2 vAt;
out float vAlong;
out vec4 vTint;
void main() {
  vAt = aPos.xy * 2.0;
  vAlong = aPos.z;
  vTint = vec4(aColor * iTint.rgb, iTint.a);
  gl_Position = project(place(aPos));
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
export const screenFrag = HEAD + GLYPH + `
in vec2 vAt;
in vec4 vTint;
uniform sampler2D uImage, uSigns, uTitle;
out vec4 color;
void main() {
  vec2 at = vAt * 0.5 + 0.5;
  float id = vTint.a - 1.0;
  if (id > 90.0) {
    // One terminal character, cut out of the air. The quad spans a single cell.
    vec2 cell = min(at, 0.999);
    if (glyph(id - 98.5, cell, dFdx(at), dFdy(at)) < 0.4) discard;
    color = vec4(vTint.rgb, 1.0);
    return;
  }
  if (id < -0.5) { color = vec4(texture(uImage, at).rgb * vTint.rgb * 1.1, 1.0); return; }
  // Signs 1 to 4 are wide, 5 to 8 are tall. See web/looks.js.
  at.y = 1.0 - at.y;
  if (id > 15.0) {
    // A letter of the neon title: a tube cut out of the air, white-hot along its middle.
    float n = floor(id - 18.5);
    vec2 tube = texture(uTitle, (vec2(mod(n, 4.0), floor(n / 4.0)) + clamp(at, 0.01, 0.99)) / vec2(4.0, 2.0)).rg;
    if (tube.r < 0.35) discard;
    float top = max(vTint.r, max(vTint.g, vTint.b));
    color = vec4(mix(vTint.rgb * tube.r, vec3(top) * 1.3, tube.g * 0.55), 1.0);
    return;
  }
  vec2 spot = id < 3.5 ? vec2(at.x * 0.5, (id + at.y) * 0.25) : vec2(0.5 + (id - 4.0 + at.x) * 0.125, at.y);
  color = vec4(texture(uSigns, spot).rgb * vTint.rgb * 1.15, 1.0);
}`;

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

/** The broken-signal look: tearing, colour fringes and dripping light. */
export const postFrag = HEAD + GLYPH + `
in vec2 vUv;
uniform sampler2D uImage, uBright, uGlow;
uniform vec2 uSize;
uniform float uTime, uCorruption, uCalm, uBloom;
const float GLITCH = 1.85;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
void main() {
  vec2 p = vUv;
  float torn = 0.0;
  float beat = mod(floor(uTime * 10.0), 1024.0), band = floor(p.y * 42.0);
  if (uCalm < 0.5 && hash(vec2(band, beat)) > 1.0 - uCorruption * uCorruption * 0.12 * GLITCH) {
    p.x += (hash(vec2(band, beat + 3.0)) - 0.5) * 0.07 * uCorruption * GLITCH;
    torn = 1.0;
  }
  vec2 d = p - 0.5;
  float r2 = dot(d, d);
  vec2 split = d * r2 * (0.006 + 0.05 * uCorruption * uCorruption * GLITCH);
  vec3 c = vec3(texture(uImage, p + split).r, texture(uImage, p).g, texture(uImage, p - split).b);
  // Light from the breach runs down the picture as columns of symbols.
  vec2 at = vec2(vUv.x * uSize.x / uSize.y * 70.0, vUv.y * 42.0);
  vec2 step_ = vec2(70.0, 42.0) / uSize.y;
  float column = floor(at.x);
  float drip = hash(vec2(column, mod(floor(uTime * 3.0), 1024.0)));
  float mark = glyph(hash(floor(at) + beat * 0.13) * 94.0, at, vec2(step_.x, 0.0), vec2(0.0, step_.y));
  if (drip > 1.0 - uCorruption * 0.3 * GLITCH) {
    vec3 run = vec3(0.0);
    for (int i = 1; i < 7; i++) {
      float f = float(i);
      vec3 q = texture(uBright, vec2(p.x, p.y + f * 0.022 * (0.4 + drip * drip))).rgb;
      float top = max(q.r, max(q.g, q.b));
      // Only red light drips, so the heroes stay clean.
      float red = (q.r - max(q.g, q.b)) / max(top, 0.001);
      run = max(run, q * smoothstep(0.45, 0.85, red) * (1.0 - f / 7.0));
    }
    c += run * (0.12 + 1.1 * mark) * uCorruption;
  }
  // One tear in four shows the text underneath, so the fight stays readable.
  if (torn > 0.5 && hash(vec2(band, beat + 9.0)) < 0.25 && hash(vec2(floor(column / 5.0), band + beat)) > 0.45) c = mix(c * 0.35, vec3(1.1, 0.07, 0.1), mark);
  c += texture(uGlow, p).rgb * uBloom + texture(uBright, p).rgb * uBloom * 0.15;
  c *= 1.0 - 0.9 * r2;
  // Too bright for the screen: keep the hue, and let only the hottest cores go white.
  float peak = max(c.r, max(c.g, c.b));
  c = mix(c / max(peak, 1.0), vec3(1.0), 0.75 * smoothstep(1.0, 7.0, peak));
  c = clamp(c + (hash(vUv * uSize) - 0.5) * 0.002, 0.0, 1.0);
  color = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0);
}`;
