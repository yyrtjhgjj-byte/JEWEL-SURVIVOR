// アクセサリーの入口の画面の背景（img/gear/hall.webp）を光線追跡で描く計算（書き出し用）。暗い広間に、泉と 3 つの四角い台座。
// 泉から台座へ細い水路が延び、磨いた黒い床に計器の目盛りのような金の象嵌が入る。
// 台座の上と前の面の、画面での位置は SPOTS（js/gear.js の置き場所と同じ値にする。tools/bake.html の window.spots で確かめる）
import { COMMON, TENTS } from '../loot/shader.js';
import { WELL_GEO, WELL_TOOLS } from './well.js';
import { WORN } from './shape.js';
export const HALL = { cam: [0, 7.9, 10.6], tgt: [0, 0.1, 0.0], fov: 0.262, spp: 160, w: 0.66 };
// 台座：[x, z, 高さ]。首飾りは泉の奥、指輪は左前、耳飾りは右前
const PEDS = { neck: [0, -2.2, 0.92], ring: [-1.12, 1.92, 0.62], ear: [1.12, 1.92, 0.62] };
const PW = 0.44;
// 台座の上の台：首飾りは布張りの胸像、耳飾りは立てかけた板、指輪は切れ目の入った丸いクッション。
// 品物の絵（tools/gear/bake.js の LAYOUT）は、首飾りと耳飾りが真正面、指輪が見下ろし 53 度・横 26 度なので、
// その向きに見えるように台を傾けてある。u は品物の絵の 1 が、この広間でいくつか
const D2R = Math.PI / 180;
// 台は、台座の内側に収まる薄い台板（高さ BH）の上に立つ。台座の面に直に立てると、傾いた下の端が面を突き抜けて、めり込んで見える
const BH = 0.05;
// 台板の上に立つ座標：右 r・面の上 v・面の手前 n。elev は面が上を向く角度、fwd は手前へずらす分
function frame(k, elev, fwd) {
  const [x, z, h] = PEDS[k], e = elev * D2R;
  return { b: [x, h + BH, z], o: [x, h + BH, z + fwd], r: [1, 0, 0], v: [0, Math.cos(e), -Math.sin(e)], n: [0, Math.sin(e), Math.cos(e)] };
}
// 胸像と板は、面（n）が見る人へ向く。クッションは、上の面（v）が手前へ 14 度下がる。slit は切れ目に直角な向き（指輪の絵の輪と、画面での傾きがそろう角度）
const BUST = { ...frame('neck', 26, 0.1), u: 0.32, neck: 2.32 }, CARD = { ...frame('ear', 36, 0.17), u: 0.29, rail: 2.08 }, PAD = { ...frame('ring', -14, 0), u: 0.345, top: 0.135, lift: 0.24 };
{ const a = Math.atan2(HALL.cam[0] - PEDS.ring[0], HALL.cam[2] - PEDS.ring[1]) - 30 * D2R; PAD.slit = [Math.sin(a), Math.cos(a)]; }
// 画面での位置（% 。左から・上から）
export function spots() {
  const { cam, tgt, fov, w } = HALL, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => a.map((v) => v / Math.hypot(...a));
  const f = norm(sub(tgt, cam)), u = norm(cross(f, [0, 1, 0])), v = cross(u, f);
  const at = (p) => { const d = sub(p, cam), z = dot(d, f) * fov; return [50 + (dot(d, u) / z / w) * 50, 50 - (dot(d, v) / z) * 50].map((x) => +x.toFixed(2)); };
  const o = {};
  for (const [k, [x, z, h]] of Object.entries(PEDS)) o[k] = { top: at([x, h, z]), face: at([x, h * 0.5, z + PW]), l: at([x - PW, h, z + PW])[0], r: at([x + PW, h, z + PW])[0], foot: at([x, 0, z + PW])[1], back: at([x, h, z - PW])[1], front: at([x, h, z + PW])[1] };
  // 品物の絵の置き場所：基準の絵（広さ half）の真ん中（%）と、箱の幅に対する幅（%）。css/style.css の .gw-set と同じ値にする
  const place = (F, y, z, half) => { const p = F.o.map((c, i) => c + F.v[i] * y + F.n[i] * z), a = at(p), b = at(p.map((c, i) => c + F.r[i] * half * F.u)); return { at: a, w: +((b[0] - a[0]) * 2).toFixed(2) }; };
  o.seat = { neck: place(BUST, (BUST.neck - WORN.half * WORN.u) * BUST.u, 0.42 * BUST.u, WORN.half * WORN.u), ear: place(CARD, (CARD.rail + 0.05 - 0.95) * CARD.u, 0.04, 1), ring: place(PAD, PAD.top + PAD.lift * PAD.u, 0, 1.024) };
  o.well = { l: at([-1.2, 0.2, 0])[0], r: at([1.2, 0.2, 0])[0], t: at([0, 0.4, -1.15])[1], b: at([0, 0, 1.2])[1], water: at([0, 0.27, 0.35]) };
  return o;
}
const P = Object.values(PEDS), g = (n) => n.toFixed(4), v3 = (a) => `vec3(${a.map(g).join(', ')})`;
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
// 台の布は 22.4（台座の布より明るく、影と石が見える）
// 台板：黒い石と、上の縁の金の線。s は台板の輪郭までの距離
void plate(float s, float y, inout vec2 h) {
  float d = max(s, abs(y + ${g(BH / 2)}) - ${g(BH / 2)}); if (d < h.x) h = vec2(d, 1.0);
  d = max(abs(s + 0.012) - 0.007, abs(y) - 0.004); if (d < h.x) h = vec2(d, 2.0);
}
void stands(vec3 p, inout vec2 h) {
  vec3 q = p - ${v3(BUST.b)}, l; float b = length(q - vec3(0.0, 0.48, 0.0)) - 0.85, d;
  if (b > 0.3) h = b < h.x ? vec2(b, 1.0) : h;
  else {
    plate(max(abs(q.x) - 0.32, abs(q.z - 0.04) - 0.2), q.y, h);
    vec3 w0 = p - ${v3(BUST.o)}; l = vec3(dot(w0, ${v3(BUST.r)}), dot(w0, ${v3(BUST.v)}), dot(w0, ${v3(BUST.n)})) / ${g(BUST.u)};
    float y = l.y, sh = clamp((y - 1.57) / 1.02, 0.0, 1.0), w = 0.86 + 0.54 * sin(1.5708 * clamp(y / 1.7, 0.0, 1.0)) - 0.655 * sh * sh * (3.0 - 2.0 * sh) * (1.3 - 0.3 * sh), t = 0.3 + 0.18 * smoothstep(0.0, 1.5, y) + 0.1 * smoothstep(1.7, 2.6, y);
    vec2 e = abs(vec2(l.x / w, l.z / t)); float k = pow(pow(e.x, 2.4) + pow(e.y, 2.4), 1.0 / 2.4), top = 3.22 + 0.05 * (1.0 - k * k);
    d = max((k - 1.0) * min(w, t), y - top) - 0.02; d = max(d * ${g(BUST.u * 0.6)}, -0.01 - q.y);
    if (d < h.x) h = vec2(d, 22.4);
    // 首の切り口の金の縁
    d = length(vec2((k - 1.0) * min(w, t) - 0.015, y - 3.19)) - 0.03; if (d * ${g(BUST.u * 0.6)} < h.x) h = vec2(d * ${g(BUST.u * 0.6)}, 2.0);
  }
  q = p - ${v3(CARD.b)}; b = length(q - vec3(0.0, 0.3, 0.0)) - 0.62;
  if (b > 0.3) h = b < h.x ? vec2(b, 1.0) : h;
  else {
    plate(max(abs(q.x) - 0.346, abs(q.z - 0.09) - 0.19), q.y, h);
    vec3 w0 = p - ${v3(CARD.o)}; l = vec3(dot(w0, ${v3(CARD.r)}), dot(w0, ${v3(CARD.v)}), dot(w0, ${v3(CARD.n)})) / ${g(CARD.u)};
    vec3 c = l - vec3(0.0, 1.21, -0.09);
    // ふくらんだ布の面と、金の枠
    float pad = 0.05 * (1.0 - pow(min(abs(c.x) / 1.15, 1.0), 4.0)) * (1.0 - pow(min(abs(c.y) / 1.2, 1.0), 4.0)); d = box3(c - vec3(0.0, 0.0, pad * 0.5), vec3(1.07, 1.16, 0.09 + pad * 0.5), 0.05);
    if (d * ${g(CARD.u * 0.85)} < h.x) h = vec2(d * ${g(CARD.u * 0.85)}, 22.4);
    d = box3(c + vec3(0.0, 0.0, 0.05), vec3(1.15, 1.24, 0.09), 0.03); if (d * ${g(CARD.u)} < h.x) h = vec2(d * ${g(CARD.u)}, 1.0);
    d = max(box3(c, vec3(1.14, 1.23, 0.08), 0.02), -box3(c, vec3(1.08, 1.17, 0.5), 0.02)); if (d * ${g(CARD.u)} < h.x) h = vec2(d * ${g(CARD.u)}, 2.0);
    // 耳飾りを掛ける金の棒
    vec3 a = l - vec3(0.0, ${g(CARD.rail)}, 0.13); a.x = max(abs(a.x) - 0.93, 0.0); d = length(a) - 0.038; vec3 k = l - vec3(0.93 * sign(l.x), ${g(CARD.rail)}, 0.05); d = min(d, max(length(k.xy) - 0.058, abs(k.z) - 0.1));
    if (d * ${g(CARD.u)} < h.x) h = vec2(d * ${g(CARD.u)}, 2.0);
  }
  q = p - ${v3(PAD.b)}; b = length(q) - 0.45;
  if (b > 0.3) h = b < h.x ? vec2(b, 1.0) : h;
  else {
    plate(length(q.xz) - 0.362, q.y, h);
    l = vec3(dot(q, ${v3(PAD.r)}), dot(q, ${v3(PAD.v)}), dot(q, ${v3(PAD.n)}));
    // 切れ目の向き：指輪の輪の向き（見る人に対して 26 度）
    float r = length(l.xz), s = dot(l.xz, vec2(${PAD.slit.map(g).join(', ')})), R = 0.325;
    float top = ${g(PAD.top)} + 0.03 * (1.0 - r * r / (R * R)) + 0.016 * exp(-s * s / 0.013) - 0.12 * exp(-abs(s) / 0.02) * smoothstep(R - 0.008, R - 0.045, r);
    vec2 e = vec2(r - R + 0.025, l.y - top + 0.025); d = max((length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.025) * 0.4, -0.01 - q.y); if (d < h.x) h = vec2(d, 22.4);
  }
}
vec2 map(vec3 p) {
  vec2 h = vec2(9.0, 0.0); float r = length(p.xz);
  if (max(r - 1.3, p.y - 0.95) < 0.2) h = well(p); else h = vec2(max(max(r - 1.3, p.y - 0.95), 0.1), 1.0);
  ${P.map(([x, z, H]) => `ped(p, vec3(${g(x)}, ${g(z)}, ${g(H)}), h);`).join('\n  ')}
  stands(p, h);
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
  vec3 o = p + n * 0.006; float t = 0.0; for (int i = 0; i < 60; i++) { vec2 h = map(o + d * t); if (h.x < 0.0008 && h.y != 3.0) return vec3(0.0); t += max(h.x * 0.85, 0.004); if (o.y + d.y * t > 2.4) break; }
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
    else if (id > 21.5) { float w = fbm(p * vec3(70.0, 30.0, 70.0)); bool st = id > 22.2; T *= (st ? vec3(0.034, 0.04, 0.066) : vec3(0.012, 0.018, 0.044)) * (0.6 + 0.9 * w); L += T * lit(p, n) + T * vec3(0.008, 0.012, 0.03) * pow(1.0 - max(0.0, -dot(n, rd)), 2.0) * 0.4; rd = cosDir(n); amb = 0.3; }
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
