export const PARTICLE_VERTEX = `
precision highp float;
attribute vec4 aFrom;
attribute vec4 aTo;
attribute vec4 aRandom;
uniform float uMix, uTime, uAspect, uPixel, uVelocity, uShock;
uniform vec4 uPlaceFrom, uPlaceTo;   // x, y, z, escala
uniform vec3 uTurnFrom, uTurnTo;     // rotação x, rotação y, ocultar o verso
uniform vec3 uLookFrom, uLookTo;     // brilho, brasas, tamanho
uniform vec2 uMouse, uShockAt;
uniform float uMouseForce;
varying vec4 vColor;

const float PI = 3.14159265;
const float CAMERA = 5.0;
const float FOCAL = 2.747;

vec3 turn(vec3 p, vec3 t) {
  float c = cos(t.y), s = sin(t.y);
  p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  c = cos(t.x); s = sin(t.x);
  return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}

void main() {
  // Cada partícula parte em um momento diferente.
  float m = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aRandom.x * 0.6, 0.0, 1.0));
  float flight = sin(m * PI);

  vec3 from = turn(aFrom.xyz, uTurnFrom);
  vec3 to = turn(aTo.xyz, uTurnTo);
  float facing = mix(
    mix(1.0, smoothstep(-0.25, 0.35, from.z), uTurnFrom.z),
    mix(1.0, smoothstep(-0.25, 0.35, to.z), uTurnTo.z), m);
  vec3 p = mix(from * uPlaceFrom.w + uPlaceFrom.xyz,
               to * uPlaceTo.w + uPlaceTo.xyz, m);
  vec3 look = mix(uLookFrom, uLookTo, m);
  float heat = mix(aFrom.w, aTo.w, m);

  // Redemoinho durante a transformação.
  float a = flight * (1.1 + aRandom.y * 1.6);
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  vec3 q = p * 1.7 + aRandom.z * 1.5;
  p += flight * (0.25 + aRandom.y * 0.75) * 0.62 * vec3(
    sin(q.y * 1.9 + uTime * 0.6) + cos(q.z * 1.3),
    sin(q.z * 1.7 + uTime * 0.5) + cos(q.x * 1.5),
    sin(q.x * 1.8 + uTime * 0.7) + cos(q.y * 1.2));
  heat = clamp(heat + flight * 0.45 * step(0.6, aRandom.z), 0.0, 1.0);

  // Respiração e tremor da luz.
  p += 0.008 * vec3(sin(uTime * 1.3 + aRandom.x * 40.0),
                    cos(uTime * 1.1 + aRandom.y * 40.0),
                    sin(uTime * 0.9 + aRandom.z * 40.0));

  // Brasas que se soltam da forma e sobem.
  float ember = step(1.0 - look.y, aRandom.w);
  float life = fract(uTime * (0.09 + aRandom.y * 0.12) + aRandom.x);
  p += ember * life * vec3(
    sin(life * 7.0 + aRandom.z * 6.3) * 0.22 + life * 0.18,
    1.5 + aRandom.z * 0.6,
    cos(life * 5.0 + aRandom.x * 6.3) * 0.3);

  p.y += uVelocity * (aRandom.y - 0.35) * 0.5;

  float depth = CAMERA - p.z;
  vec2 screen = p.xy * FOCAL / depth;

  // O mouse abre caminho entre as partículas.
  vec2 away = screen - uMouse * vec2(uAspect, 1.0);
  float near = exp(-dot(away, away) * 16.0) * uMouseForce;
  screen += normalize(away + 0.0001) * near * (0.05 + aRandom.y * 0.15);
  // Onda de choque do clique.
  vec2 blast = screen - uShockAt * vec2(uAspect, 1.0);
  float front = (length(blast) - uShock * 2.6) * 7.0;
  float ring = exp(-front * front) * (1.0 - uShock);
  screen += normalize(blast + 0.0001) * ring * (0.12 + aRandom.y * 0.25);
  heat = clamp(heat + ring * 0.9 + near * 0.35, 0.0, 1.0);

  float twinkle = 0.65 + 0.35 * sin(uTime * (1.0 + aRandom.x * 3.0) + aRandom.y * 60.0);
  float big = 1.0 + 2.6 * step(0.985, aRandom.z);
  gl_PointSize = uPixel * look.z * (0.55 + aRandom.x * 0.9) * big
    * (1.0 + ember * 0.5 * (1.0 - life)) * 5.0 / max(depth, 0.6);
  gl_Position = vec4(screen.x / uAspect, screen.y, 0.0, depth < 0.5 ? -1.0 : 1.0);

  vec3 cool = mix(vec3(0.34, 0.56, 1.0), vec3(0.88, 0.94, 1.0), aRandom.y);
  vec3 fire = mix(vec3(1.0, 0.2, 0.02), vec3(1.0, 0.62, 0.18), aRandom.y);
  float alpha = look.x * twinkle * mix(0.06, 1.0, facing)
    * mix(1.0, (1.0 - life) * smoothstep(0.0, 0.08, life), ember)
    * (1.0 + ring * 2.0);
  vColor = vec4(mix(cool, fire, heat), alpha);
}`;

export const PARTICLE_FRAGMENT = `
precision mediump float;
varying vec4 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, d);
  gl_FragColor = vec4(vColor.rgb * vColor.a * a, 1.0);
}`;

export const SCREEN_VERTEX = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

/** Névoa, raios de luz vindos do alto e fogo. Roda em baixa resolução. */
export const ATMOSPHERE_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform float uTime, uAspect, uFire, uRays, uScroll;
uniform vec2 uLight, uPointer;
uniform float uPointerForce;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
  vec3 color = mix(vec3(0.0, 0.016, 0.05), vec3(0.0, 0.045, 0.125), vUv.y);

  // Névoa
  vec2 drift = vec2(uTime * 0.02, uScroll * 0.35 - uTime * 0.012);
  float warp = fbm(p * 1.4 - drift);
  float fog = fbm(p * 2.0 + warp * 1.6 - drift);
  color += vec3(0.01, 0.085, 0.24) * smoothstep(0.35, 0.95, fog);
  color += vec3(0.02, 0.14, 0.3) * pow(fog, 5.0) * 2.2;

  // Luz líquida: filamentos que se dobram e fogem do mouse
  vec2 away = p - uPointer * vec2(uAspect, 1.0) * 0.5;
  float push = exp(-dot(away, away) * 9.0) * uPointerForce;
  vec2 l = p * 1.1 + away * push * 1.6 + vec2(uTime * 0.025, uScroll * 0.22);
  vec2 bend = vec2(fbm(l + uTime * 0.04), fbm(l + vec2(5.2, 1.3) - uTime * 0.03));
  float liquid = fbm(l + bend * 2.4);
  float silk = pow(1.0 - abs(liquid * 2.0 - 0.95), 9.0);
  vec3 sheen = mix(vec3(0.1, 0.3, 0.75), vec3(0.6, 0.78, 1.0), silk);
  color += sheen * silk * (0.2 + push * 0.45) * smoothstep(0.25, 0.75, bend.x + push * 0.3);

  // Raios volumétricos
  vec2 ray = p - uLight;
  float angle = atan(ray.x, -ray.y);
  float beams = noise(vec2(angle * 7.0 + uTime * 0.07, uTime * 0.05))
    * noise(vec2(angle * 17.0 - uTime * 0.1, 3.7));
  float reach = exp(-length(ray) * 1.15);
  vec3 tint = mix(vec3(0.35, 0.58, 1.0), vec3(1.0, 0.48, 0.16), uFire * 0.75);
  color += tint * smoothstep(0.12, 0.75, beams) * reach * uRays
    * smoothstep(1.7, 0.2, abs(angle));
  color += tint * 0.22 * exp(-length(ray) * 3.4) * uRays;

  // Fogo
  if (uFire > 0.01) {
    vec2 f = vec2(p.x * 4.2, vUv.y * 2.3 - uTime * 0.75);
    f.x += (fbm(f * 0.8) - 0.5) * 1.8;
    float n = fbm(f) * 0.65 + (1.0 - abs(fbm(f * 1.7 + 4.0) * 2.0 - 1.0)) * 0.4;
    float flame = smoothstep(0.0, 0.95, n * 1.35 - vUv.y * 1.35 - 0.3);
    vec3 heat = mix(vec3(0.5, 0.05, 0.0), vec3(1.0, 0.42, 0.08), flame);
    heat = mix(heat, vec3(1.0, 0.72, 0.32), smoothstep(0.6, 1.0, flame));
    color = mix(color, heat, flame * uFire * 0.85);
  }
  gl_FragColor = vec4(color, 1.0);
}`;

export const BLUR_FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uStep;
void main() {
  vec3 c = texture2D(uImage, vUv).rgb * 0.227;
  c += (texture2D(uImage, vUv + uStep * 1.385).rgb + texture2D(uImage, vUv - uStep * 1.385).rgb) * 0.316;
  c += (texture2D(uImage, vUv + uStep * 3.231).rgb + texture2D(uImage, vUv - uStep * 3.231).rgb) * 0.07;
  gl_FragColor = vec4(c, 1.0);
}`;

/** Junta tudo: distorção, aberração cromática, brilho, vinheta e grão. */
export const COMPOSITE_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uAtmosphere, uScene, uGlow, uHalo;
uniform float uVelocity, uTime, uAspect, uShock, uDim;
uniform vec2 uShockAt;

float grain(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  vec2 center = uv - 0.5;

  vec2 blast = (uv * 2.0 - 1.0 - uShockAt) * vec2(uAspect, 1.0);
  float front = (length(blast) - uShock * 2.6) * 6.0;
  float ring = exp(-front * front) * (1.0 - uShock);
  uv -= normalize(blast + 0.0001) * ring * 0.03;

  vec2 split = center * dot(center, center) * (0.006 + abs(uVelocity) * 0.09)
    + normalize(blast + 0.0001) * ring * 0.008;
  vec3 scene = vec3(texture2D(uScene, uv + split).r,
                    texture2D(uScene, uv).g,
                    texture2D(uScene, uv - split).b);
  vec3 glow = texture2D(uGlow, uv).rgb;
  vec3 halo = vec3(texture2D(uHalo, uv + split * 2.0).r,
                   texture2D(uHalo, uv).g,
                   texture2D(uHalo, uv - split * 2.0).b);
  vec3 light = scene + glow * 0.9 + halo * 1.15;

  vec3 color = texture2D(uAtmosphere, uv).rgb;
  color = 1.0 - (1.0 - color) * exp(-light * 1.25);
  color += vec3(0.2, 0.4, 0.9) * ring * 0.16;
  color *= uDim;
  color *= 1.0 - dot(center, center) * 0.85;
  color += (grain(gl_FragCoord.xy) - 0.5) * 0.035;
  gl_FragColor = vec4(color, 1.0);
}`;
