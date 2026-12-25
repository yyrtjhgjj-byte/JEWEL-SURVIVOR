// アクセサリーの入口の画面の背景（img/gear/hall.webp）を光線追跡で描く計算（書き出し用）。暗い広間に、泉と 3 つの四角い台座。
// 泉から台座へ細い水路が延び、磨いた黒い床に計器の目盛りのような金の象嵌が入る。
// 台座の上と前の面の、画面での位置は SPOTS（js/gear.js の置き場所と同じ値にする。tools/gear-bake.html の window.spots で確かめる）
import { COMMON, TENTS } from '../loot/shader.js';
import { WELL_GEO, WELL_TOOLS } from './well.js';
export const HALL = { cam: [0, 7.9, 10.6], tgt: [0, 0.1, 0.0], fov: 0.262, spp: 160, w: 0.66 };
// 台座：[x, z, 高さ]。首飾りは泉の奥、指輪は左前、耳飾りは右前
export const PEDS = { neck: [0, -2.2, 0.92], ring: [-1.12, 1.92, 0.62], ear: [1.12, 1.92, 0.62] };
const PW = 0.44;
// 画面での位置（% 。左から・上から）
export function spots() {
  const { cam, tgt, fov, w } = HALL, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => a.map((v) => v / Math.hypot(...a));
  const f = norm(sub(tgt, cam)), u = norm(cross(f, [0, 1, 0])), v = cross(u, f);
  const at = (p) => { const d = sub(p, cam), z = dot(d, f) * fov; return [50 + (dot(d, u) / z / w) * 50, 50 - (dot(d, v) / z) * 50].map((x) => +x.toFixed(2)); };
  const o = {};
  for (const [k, [x, z, h]] of Object.entries(PEDS)) o[k] = { top: at([x, h, z]), face: at([x, h * 0.5, z + PW]), l: at([x - PW, h, z + PW])[0], r: at([x + PW, h, z + PW])[0], foot: at([x, 0, z + PW])[1], back: at([x, h, z - PW])[1], front: at([x, h, z + PW])[1] };
  o.well = { l: at([-1.2, 0.2, 0])[0], r: at([1.2, 0.2, 0])[0], t: at([0, 0.4, -1.15])[1], b: at([0, 0, 1.2])[1], water: at([0, 0.27, 0.35]) };
  return o;
}
const P = Object.values(PEDS), g = (n) => n.toFixed(3);
export const hallFrag = COMMON.replace('vec3 env(vec3 d) {', `#define TENT(d) (${TENTS.gold} * 0.4)\nvec3 env(vec3 d) {`) + WELL_GEO + `
const float CW = 0.085;
// 水路：泉から台座まで（xz 平面の線分までの距離）
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
float canal(vec2 p) { return ${P.map(([x, z]) => `min(seg(p, vec2(0.0), vec2(${g(x)}, ${g(z)}))`).join(', ')}, 9.0${')'.repeat(P.length)}; }
// 床の金の象嵌：二重の輪と目盛り、外の大きな輪
float inlay(vec2 p) {
  float r = length(p), a = atan(p.x, p.y), d = abs(r - 1.5) - 0.011; d = min(d, abs(r - 1.86) - 0.007);
  float N = 72.0, k = floor(a / (2.0 * PI) * N + 0.5), la = a - k * 2.0 * PI / N, lng = mod(k, 6.0) < 0.5 ? 0.29 : 0.12;
  d = min(d, max(abs(sin(la) * r) - 0.0055, max(r - 1.86, 1.86 - lng - r)));
  d = min(d, abs(r - 3.42) - 0.009); d = min(d, abs(r - 3.5) - 0.004);
  return d;
}
float box3(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
// 材質（泉のほか）：20 床、21 床の金、22 台座の布、23 水路の底
void ped(vec3 p, vec3 c, inout vec2 h) {
  vec3 q = p - vec3(c.x, 0.0, c.y); float H = c.z, w = ${g(PW)};
  if (max(max(abs(q.x), abs(q.z)) - w - 0.1, q.y - H - 0.1) > 0.25) { float b = max(max(abs(q.x), abs(q.z)) - w - 0.1, q.y - H - 0.1); if (b < h.x) h = vec2(b, 1.0); return; }
  float d = box3(q - vec3(0.0, H * 0.5, 0.0), vec3(w - 0.035, H * 0.5, w - 0.035), 0.012);
  d = min(d, box3(q - vec3(0.0, H - 0.035, 0.0), vec3(w, 0.035, w), 0.012)); d = min(d, box3(q - vec3(0.0, 0.04, 0.0), vec3(w + 0.02, 0.045, w + 0.02), 0.012));
  // 上の面は布を張ったくぼみ
  d = max(d, -box3(q - vec3(0.0, H, 0.0), vec3(w - 0.075, 0.03, w - 0.075), 0.01));
  if (d < h.x) h = vec2(d, 1.0);
  float f = box3(q - vec3(0.0, H - 0.035, 0.0), vec3(w - 0.07, 0.022, w - 0.07), 0.02); if (f < h.x) h = vec2(f, 22.0);
  // 金の線：上の縁と、くぼみの縁、前の面の細い枠
  float e = max(box3(q - vec3(0.0, H - 0.078, 0.0), vec3(w - 0.024, 0.0065, w - 0.024), 0.004), -1.0); vec2 m = abs(q.xz); float rim = max(abs(max(m.x, m.y) - (w - 0.066)) - 0.0065, abs(q.y - H) - 0.004); e = min(e, rim); if (e < h.x) h = vec2(e, 2.0);
}
vec2 map(vec3 p) {
  vec2 h = vec2(9.0, 0.0); float r = length(p.xz);
  if (max(r - 1.3, p.y - 0.95) < 0.2) h = well(p); else h = vec2(max(max(r - 1.3, p.y - 0.95), 0.1), 1.0);
  ${P.map(([x, z, H]) => `ped(p, vec3(${g(x)}, ${g(z)}, ${g(H)}), h);`).join('\n  ')}
  float c = canal(p.xz) - CW, walls = min(p.y + 0.07, max(p.y, -c));
  if (walls < h.x) h = vec2(walls, c < 0.0 && p.y < -0.055 ? 23.0 : 20.0);
  // 水路の縁の金
  float e = max(abs(c - 0.012) - 0.007, abs(p.y) - 0.004); if (e < h.x) h = vec2(e, 2.0);
  return h;
}
` + WELL_TOOLS.replace('t > 14.0', 't > 26.0').replace('i < 190', 'i < 260') + `
// 灯り：上からの 1 つの大きな光（真ん中が明るく、まわりは闇へ落ちる）と、台座ごとの細い光
vec3 lit(vec3 p, vec3 n) {
  vec3 L, c; float k = rnd();
  vec3 j = vec3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5);
  if (k < 0.5) { L = vec3(-3.4, 9.0, 3.4) + j * 1.6; c = vec3(0.7, 0.82, 1.0) * 1.1 * pow(smoothstep(4.6, 0.4, length(p.xz - vec2(0.0, 0.1))), 1.35); }
  else { int i = int(rnd() * 2.999); vec3 q = i == 0 ? vec3(${P[0].map(g).join(', ')}) : i == 1 ? vec3(${P[1].map(g).join(', ')}) : vec3(${P[2].map(g).join(', ')}); L = vec3(q.x, 7.5, q.y + 1.3) + j * 0.5; c = vec3(1.0, 0.86, 0.66) * 3.2 * 3.0 * pow(smoothstep(1.25, 0.18, length(p.xz - q.xy)), 1.5); }
  if (max(c.x, c.z) < 0.004) return vec3(0.0);
  vec3 d = normalize(L - p); float nl = dot(n, d); if (nl <= 0.0) return vec3(0.0);
  vec3 o = p + n * 0.006; float t = 0.0; for (int i = 0; i < 60; i++) { vec2 h = map(o + d * t); if (h.x < 0.0008 && h.y != 3.0) return vec3(0.0); t += max(h.x * 0.85, 0.004); if (o.y + d.y * t > 1.7) break; }
  return c * nl * 2.0;
}
vec4 shade(vec3 ro, vec3 rd) {
  vec3 L = vec3(0.0), T = vec3(1.0); bool wet = false; float amb = 1.0;
  for (int b = 0; b < 8; b++) {
    vec2 h = march(ro, rd); float tw = 1e9; int which = 0;
    if (abs(rd.y) > 1e-5) {
      float t = (WY - ro.y) / rd.y; if (t > 0.002 && length((ro + rd * t).xz) < WR) { tw = t; which = 1; }
      t = (UY - ro.y) / rd.y; if (t > 0.002 && t < tw && length((ro + rd * t).xz) < UR) { tw = t; which = 2; }
      t = (-0.022 - ro.y) / rd.y; vec2 q = (ro + rd * t).xz; if (t > 0.002 && t < tw && canal(q) < CW && length(q) > 1.12) { tw = t; which = 3; }
    }
    float t = h.x < 0.0 ? 1e9 : h.x; bool water = tw < t; t = min(t, tw);
    if (t > 1e8) { L += T * env(rd) * (b == 0 ? 0.0 : amb); break; }
    vec3 p = ro + rd * t; if (wet) T *= exp(-t * vec3(2.3, 0.62, 0.38));
    if (water) {
      vec3 n = which == 1 ? wave(p.xz) : which == 2 ? normalize(wave(p.xz * 1.7 + 2.0) + vec3(0.0, 0.6, 0.0)) : normalize(vec3((noise(p * 14.0) - 0.5) * 0.16, 1.0, (noise(p * 14.0 + 5.0) - 0.5) * 0.16)); if (which == 2) L += T * vec3(0.012, 0.05, 0.08);
      if (rd.y > 0.0) n = -n; float c = max(0.0, -dot(rd, n)), F = 0.02 + 0.98 * pow(1.0 - c, 5.0), eta = rd.y < 0.0 ? 1.0 / 1.33 : 1.33; vec3 q = refract(rd, n, eta); if (dot(q, q) < 0.01) F = 1.0;
      float pr = clamp(F, 0.15, 1.0); if (rnd() < pr) { T *= F / pr; rd = reflect(rd, n); } else { T *= (1.0 - F) / (1.0 - pr); rd = q; wet = !wet; }
      ro = p + rd * 0.004; continue;
    }
    vec3 n = nrm(p); if (dot(n, rd) > 0.0) n = normalize(n - 1.01 * dot(n, rd) * rd);
    float f = pow(1.0 - max(0.0, -dot(n, rd)), 5.0), id = h.y; bool floor_ = id > 19.5 && id < 20.5;
    if (floor_ && p.y > -0.01 && inlay(p.xz) < 0.0 && canal(p.xz) > CW + 0.03 && length(p.xz) > 1.25) id = 2.0;
    if (id < 1.5 || (floor_ && id > 19.0)) {
      float v = fbm(p * (floor_ ? 1.5 : 3.2) + 4.0), vein = smoothstep(0.03, 0.0, abs(v - 0.5)); vec3 c = floor_ ? mix(vec3(0.010, 0.012, 0.020), vec3(0.07, 0.085, 0.12), vein * 0.35) : mix(vec3(0.026, 0.028, 0.042), vec3(0.3, 0.33, 0.42), vein * 0.4) + 0.016 * v;
      // 泉の光が床に落ちる
      if (floor_) L += T * vec3(0.012, 0.055, 0.085) * exp(-pow(max(0.0, length(p.xz) - 1.2) * 1.5, 1.4)) * (0.7 + 0.6 * caustic(p.xz * 0.8));
      float F = 0.05 + 0.95 * f, q = clamp(F, 0.2, 0.9); if (rnd() < q) { T *= F / q; rd = reflect(rd, ggx(n, floor_ ? 0.14 + 0.05 * v : 0.12 + 0.1 * v)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); amb = floor_ ? 0.1 * smoothstep(4.0, 1.3, length(p.xz)) : 0.55; } else { T *= c * (1.0 - F) / (1.0 - q); L += T * lit(p, n); rd = cosDir(n); amb = 0.25; }
    }
    else if (id < 2.5 || (id > 4.5 && id < 5.5)) { if (wet) L += T * vec3(1.0, 0.6, 0.16) * (0.16 + 0.6 * caustic(p.xz)); else L += T * vec3(1.0, 0.66, 0.24) * 0.1 * lit(p, n); rd = reflect(rd, ggx(n, 0.16)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); T *= vec3(1.0, 0.66, 0.24) + 0.3 * f; amb = 1.0; }
    else if (id < 3.5) { L += T * vec3(0.14, 0.32, 0.4) * (0.45 + 0.8 * f); T *= vec3(0.75, 0.9, 0.95); if (rnd() < 0.35 + 0.6 * f) { rd = reflect(rd, n); } else rd = refract(rd, n, 0.88); ro = p + rd * 0.05; amb = 1.0; continue; }
    else if (id < 4.5 || id > 22.5) { float k = caustic(p.xz * (id > 22.5 ? 1.6 : 1.0)); vec3 c = vec3(0.02, 0.085, 0.15) * (0.6 + 0.8 * fbm(p * 5.0)); float far = id > 22.5 ? 0.85 * smoothstep(3.0, 1.0, length(p.xz)) + 0.25 : 1.0 - 0.5 * smoothstep(0.55, 1.0, length(p.xz)); L += T * (c * 0.55 + vec3(0.1, 0.42, 0.62) * k * 0.42) * far; T *= c * 1.6; rd = cosDir(n); amb = 0.4; }
    else if (id > 21.5) { float w = fbm(p * vec3(70.0, 30.0, 70.0)); T *= vec3(0.007, 0.011, 0.028) * (0.6 + 0.9 * w); L += T * lit(p, n) + T * vec3(0.008, 0.012, 0.03) * pow(1.0 - max(0.0, -dot(n, rd)), 2.0) * 0.4; rd = cosDir(n); amb = 0.3; }
    else { vec3 c = GEM[int(id - 5.9)]; L += T * c * (0.35 + 1.1 * pow(max(0.0, -dot(n, rd)), 2.0) * (0.5 + caustic(p.xz))); float F = 0.06 + 0.9 * f; T *= F + c * 0.12; rd = reflect(rd, n); }
    ro = p + n * 0.003; float k = max(T.x, max(T.y, T.z)); if (k < 0.004) break; if (b > 2) { k = min(k, 0.95); if (rnd() > k) break; T /= k; }
  }
  return vec4(min(L, vec3(7.0)), 1.0);
}
void main() {
  rs = hashu(uint(gl_FragCoord.x) + 4096u * uint(gl_FragCoord.y) + 16777619u * uint(uSeed + 1)) | 1u; rnd(); rnd();
  vec2 q = (gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5 * uRes) / uRes.y * 2.0;
  vec3 w = normalize(uTgt - uCam), u = normalize(cross(w, vec3(0, 1, 0))), v = cross(u, w);
  o = shade(uCam, normalize(w + (u * q.x + v * q.y) * uFov));
}`;
