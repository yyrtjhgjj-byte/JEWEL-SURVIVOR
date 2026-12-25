// アクセサリーの画面の真ん中の泉（img/gear/well.webp）を光線追跡で描く計算（書き出し用）。黒い石の水盤と、上の皿から落ちる水。底に金貨と宝石が沈む
import { COMMON, TENTS } from '../loot/shader.js';
export const WELL = { cam: [0, 5.1, 6.4], tgt: [0, 0.185, 0.09], fov: 0.119, spp: 320 };
export const wellFrag = COMMON.replace('vec3 env(vec3 d) {', `#define TENT(d) (${TENTS.gold} * 0.45)\nvec3 env(vec3 d) {`) + `
const float WY = 0.27, WR = 0.965, UY = 0.735, UR = 0.4;
float boxr(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// 材質：1 黒い石、2 金、3 落ちる水、4 底、5 金貨、6 以上は宝石の色
vec2 map(vec3 p) {
  float r = length(p.xz), a = atan(p.x, p.z); vec2 q = vec2(r, p.y);
  float N = 12.0, la = (fract(a / (2.0 * PI) * N + 0.5) - 0.5) / N * 2.0 * PI, fl = 0.012 * cos(la * N);
  float d = boxr(q - vec2(1.045 + fl, 0.17), vec2(0.065, 0.19), 0.03);
  d = smin(d, boxr(q - vec2(1.06, 0.375), vec2(0.105, 0.035), 0.03), 0.03);
  d = smin(d, boxr(q - vec2(1.05, 0.02), vec2(0.17, 0.05), 0.02), 0.03);
  // 皿と柱
  float bowl = abs(length(q - vec2(0.0, 1.14)) - 0.57) - 0.02; bowl = smax(bowl, p.y - 0.77, 0.02);
  float col = r - (0.075 + 0.05 * smoothstep(0.3, 0.05, p.y) + 0.035 * smoothstep(0.42, 0.56, p.y) + 0.02 * exp(-pow((p.y - 0.4) * 22.0, 2.0))); col = max(col, max(-p.y, p.y - 0.6));
  d = min(d, smin(bowl, col, 0.05));
  vec2 h = vec2(d, 1.0);
  // 金の線：縁の上と皿の縁。皿の真ん中の飾り
  float g = min(length(q - vec2(1.0, 0.412)) - 0.013, length(q - vec2(1.12, 0.412)) - 0.013); g = min(g, length(q - vec2(0.436, 0.772)) - 0.018);
  g = min(g, length(p - vec3(0.0, 0.83, 0.0)) - 0.052); g = min(g, max(r - 0.034, abs(p.y - 0.74) - 0.09));
  if (g < h.x) h = vec2(g, 2.0);
  // 8 本の水
  float lb = (fract(a / (2.0 * PI) * 8.0) - 0.5) / 8.0 * 2.0 * PI, ty = clamp((0.775 - p.y) / 0.5, 0.0, 1.0), rc = 0.445 + 0.2 * sqrt(ty);
  float w = length(vec2((r - rc) * 0.75, sin(lb) * r)) - (0.017 - 0.006 * ty + 0.003 * sin(p.y * 70.0 + floor(a * 4.0))); w = max(w, max(p.y - 0.785, WY - 0.02 - p.y)) * 0.6;
  if (w < h.x) h = vec2(w, 3.0);
  // 底と、沈んだもの
  float f = max(abs(p.y) - 0.03, r - 1.05); if (f < h.x) h = vec2(f, 4.0);
  if (r < 1.02 && p.y < 0.16) {
    for (int k = 0; k < 2; k++) {
      float s = k == 0 ? 0.155 : 0.21; vec2 o = k == 0 ? vec2(0.0) : vec2(0.07, 0.11), c = floor((p.xz + o) / s), m = (p.xz + o) - (c + 0.5) * s; vec3 e = h33(vec3(c, float(k) * 7.0 + 2.0));
      vec2 at = (c + 0.5) * s - o; float keep = step(e.x, k == 0 ? 0.62 : 0.4) * step(length(at), 0.86) * step(0.17, length(at)); if (keep < 0.5) continue;
      vec3 t = vec3(m.x - (e.y - 0.5) * s * 0.4, p.y - 0.045, m.y - (e.z - 0.5) * s * 0.4); t.yz *= rot((e.y - 0.5) * 0.9); t.xy *= rot((e.z - 0.5) * 0.9);
      if (k == 0) { float cd = boxr(vec2(length(t.xz), t.y), vec2(0.044, 0.009), 0.004); if (cd < h.x) h = vec2(cd, 5.0); }
      else { t.xz *= rot(e.x * 9.0); vec3 b = abs(t - vec3(0.0, 0.012, 0.0)); float gd = max(max(b.x * 0.87 + b.z * 0.5, b.z), b.y * 1.1 + max(b.x, b.z) * 0.5 - 0.012) - 0.04; if (gd < h.x) h = vec2(gd, 6.0 + floor(e.z * 5.99)); }
    }
  }
  return h;
}
vec3 nrm(vec3 p) { vec2 e = vec2(0.001, -0.001); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
vec2 march(vec3 ro, vec3 rd) { float t = 0.0; for (int i = 0; i < 190; i++) { vec2 h = map(ro + rd * t); if (h.x < 0.0006) return vec2(t, h.y); t += h.x * 0.8; if (t > 14.0) break; } return vec2(-1.0); }
vec3 cosDir(vec3 n) { float a = rnd() * 2.0 * PI, z = rnd() * 2.0 - 1.0, r = sqrt(max(0.0, 1.0 - z * z)); return normalize(n + vec3(r * cos(a), r * sin(a), z) * 0.999); }
vec3 ggx(vec3 n, float ro) { float a = ro * ro, u = rnd(), th = atan(a * sqrt(u / max(1e-5, 1.0 - u))), ph = rnd() * 2.0 * PI; vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); return normalize(n * cos(th) + (t * cos(ph) + b * sin(ph)) * sin(th)); }
// 水面の傾き：落ちる水のまわりの輪と、ゆるい揺れ
vec3 wave(vec2 p) {
  vec2 g = vec2(0.0);
  for (int i = 0; i < 8; i++) { float a = (float(i) + 0.5) / 8.0 * 2.0 * PI; vec2 c = vec2(sin(a), cos(a)) * 0.645, d = p - c; float l = length(d) + 1e-3; g += d / l * cos(l * 62.0) * 0.16 * exp(-l * 7.5); }
  float e = 0.01; g += vec2(noise(vec3((p + vec2(e, 0.0)) * 5.0, 1.0)) - noise(vec3((p - vec2(e, 0.0)) * 5.0, 1.0)), noise(vec3((p + vec2(0.0, e)) * 5.0, 1.0)) - noise(vec3((p - vec2(0.0, e)) * 5.0, 1.0))) * 0.55;
  return normalize(vec3(-g.x, 1.0, -g.y));
}
float caustic(vec2 p) { float s = 0.0; for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 6.5 : 10.5) + float(k) * 3.7; q += 0.5 * vec2(noise(vec3(q, 2.0)), noise(vec3(q, 8.0))); vec2 v = voro(vec3(q, 0.5)); s += pow(1.0 - smoothstep(0.0, 0.32, v.y - v.x), 3.0) * (k == 0 ? 1.0 : 0.6); } return s; }
const vec3 GEM[6] = vec3[6](vec3(0.9, 0.05, 0.16), vec3(0.12, 0.25, 1.0), vec3(0.06, 0.75, 0.32), vec3(0.62, 0.2, 1.0), vec3(1.0, 0.55, 0.08), vec3(0.75, 0.9, 1.0));
vec4 shade(vec3 ro, vec3 rd) {
  vec3 L = vec3(0.0), T = vec3(1.0); float al = 0.0; bool wet = false;
  for (int b = 0; b < 9; b++) {
    vec2 h = march(ro, rd); float tw = 1e9; int which = 0;
    if (abs(rd.y) > 1e-5) { float t = (WY - ro.y) / rd.y; if (t > 0.002 && length((ro + rd * t).xz) < WR) { tw = t; which = 1; } t = (UY - ro.y) / rd.y; if (t > 0.002 && t < tw && length((ro + rd * t).xz) < UR) { tw = t; which = 2; } }
    float t = h.x < 0.0 ? 1e9 : h.x; bool water = tw < t; t = min(t, tw);
    if (t > 1e8) { if (b > 0) L += T * env(rd); break; }
    al = 1.0; vec3 p = ro + rd * t; if (wet) T *= exp(-t * vec3(2.3, 0.62, 0.38));
    if (water) {
      vec3 n = which == 1 ? wave(p.xz) : normalize(wave(p.xz * 1.7 + 2.0) + vec3(0.0, 0.6, 0.0)); if (which == 2) { L += T * vec3(0.012, 0.05, 0.08); }
      if (rd.y > 0.0) n = -n; float c = max(0.0, -dot(rd, n)), F = 0.02 + 0.98 * pow(1.0 - c, 5.0), eta = rd.y < 0.0 ? 1.0 / 1.33 : 1.33; vec3 q = refract(rd, n, eta); if (dot(q, q) < 0.01) F = 1.0;
      float pr = clamp(F, 0.15, 1.0); if (rnd() < pr) { T *= F / pr; rd = reflect(rd, n); } else { T *= (1.0 - F) / (1.0 - pr); rd = q; wet = !wet; }
      ro = p + rd * 0.004; continue;
    }
    vec3 n = nrm(p); if (dot(n, rd) > 0.0) n = normalize(n - 1.01 * dot(n, rd) * rd);
    float f = pow(1.0 - max(0.0, -dot(n, rd)), 5.0), id = h.y;
    if (id < 1.5) { float v = fbm(p * 3.2 + 4.0), vein = smoothstep(0.035, 0.0, abs(v - 0.5)); vec3 c = mix(vec3(0.026, 0.028, 0.042), vec3(0.3, 0.33, 0.42), vein * 0.4) + 0.016 * v; float F = 0.05 + 0.95 * f, q = clamp(F, 0.15, 0.9); if (rnd() < q) { T *= F / q; rd = reflect(rd, ggx(n, 0.12 + 0.1 * v)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); } else { T *= c * (1.0 - F) / (1.0 - q); rd = cosDir(n); } }
    else if (id < 2.5 || (id > 4.5 && id < 5.5)) { if (wet) L += T * vec3(1.0, 0.6, 0.16) * (0.16 + 0.6 * caustic(p.xz)); rd = reflect(rd, ggx(n, 0.14)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); T *= vec3(1.0, 0.66, 0.24) + 0.3 * f; }
    else if (id < 3.5) { L += T * vec3(0.14, 0.32, 0.4) * (0.45 + 0.8 * f); T *= vec3(0.75, 0.9, 0.95); if (rnd() < 0.35 + 0.6 * f) { rd = reflect(rd, n); } else rd = refract(rd, n, 0.88); ro = p + rd * 0.05; continue; }
    else if (id < 4.5) { float k = caustic(p.xz); vec3 c = vec3(0.02, 0.085, 0.15) * (0.6 + 0.8 * fbm(p * 5.0)); L += T * (c * 0.55 + vec3(0.1, 0.42, 0.62) * k * 0.42) * (1.0 - 0.5 * smoothstep(0.55, 1.0, length(p.xz))); T *= c * 1.6; rd = cosDir(n); }
    else { vec3 c = GEM[int(id - 5.9)]; L += T * c * (0.35 + 1.1 * pow(max(0.0, -dot(n, rd)), 2.0) * (0.5 + caustic(p.xz))); float F = 0.06 + 0.9 * f; T *= F + c * 0.12; rd = reflect(rd, n); }
    ro = p + n * 0.003; float k = max(T.x, max(T.y, T.z)); if (k < 0.004) break; if (b > 3) { k = min(k, 0.95); if (rnd() > k) break; T /= k; }
  }
  return vec4(min(L, vec3(7.0)), al);
}
void main() {
  rs = hashu(uint(gl_FragCoord.x) + 4096u * uint(gl_FragCoord.y) + 16777619u * uint(uSeed + 1)) | 1u; rnd(); rnd();
  vec2 q = (gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5 * uRes) / uRes.y * 2.0;
  vec3 w = normalize(uTgt - uCam), u = normalize(cross(w, vec3(0, 1, 0))), v = cross(u, w);
  o = shade(uCam, normalize(w + (u * q.x + v * q.y) * uFov)); o.rgb *= o.a;
}`;
