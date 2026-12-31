// 装備品（指輪・首飾り・耳飾り）の金属を光線追跡で描く計算（書き出し用。アプリからは読まない）
// 石は js/gem-gl.js がそのまま描き、bake.js が「奥の金属 → 石 → 手前の金属（爪・縁）」の順に重ねる。
// 1 本の光線で金と銀の色を同時に数えるので、2 色とも 1 回で描ける。寸法の単位：台座は石の半径が 1、ほかは絵の座標
import { COMMON, TENTS } from '../loot/shader.js';
const HEAD = COMMON.replace('uniform float uFov; uniform sampler2D uTex;\nout vec4 o;', `uniform float uFov; uniform sampler2D uOut;
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
uniform vec2 uZ; uniform float uPer, uRin, uEdge; uniform vec4 uPr[6]; uniform int uNP, uSty, uCab, uNPl, uNM, uNG; uniform vec3 uAbc, uGemC;
uniform vec4 uG[2]; uniform mat3 uGR[2]; uniform vec4 uPl[112]; uniform vec4 uM[48]; uniform vec3 uMn[48];`)
  .replace('vec3 env(vec3 d) {', `#define TENTG(d) (${TENTS.gold})\n#define TENTS(d) (vec3(0.92, 0.95, 1.0) * (0.03 + 0.2 * pow(smoothstep(-0.8, 1.0, dot(d, normalize(vec3(-0.7, 0.1, 0.8)))), 2.4)))\nvec3 env(vec3 d) {`).replace('return c + TENT(d);', 'return c;');

// 台座（石の座標 q。x 右・y 上・z 石の正面）。戻り値は（距離, 材質）。材質 1 金属、2 石（映り込み用の大まかな形）
const SETTING = (OX) => `
vec4 ol(vec2 p) { vec2 u = p / ${(2 * OX).toFixed(3)} + 0.5, c = clamp(u, 0.006, 0.994); vec4 v = texture(uOut, c); v.x += length(u - c) * ${(2 * OX).toFixed(3)}; return v; }
// 縁に N 個並べた粒の、いちばん近い粒までの縁に沿った長さ
float arc(vec4 v, float N) { return (fract(atan(v.a, v.b) / (2.0 * PI) * N + 0.5) - 0.5) / N * uPer; }
vec2 setting(vec3 q) {
  float bs = length(q - vec3(0.0, 0.0, -0.2)) - 1.75; if (bs > 0.25) return vec2(bs, 1.0);
  vec4 v = ol(q.xy); float o = v.x, d = 9.0;
  if (uSty != 1) {
    for (int i = 0; i < 6; i++) {
      if (i >= uNP) break; vec4 c = uPr[i];
      vec3 a = vec3(c.xy * 0.5, -0.86), m = vec3(c.xy + c.zw * 0.055, -0.06), e = vec3(c.xy - c.zw * 0.13, uZ.x * 0.36 + 0.05);
      d = min(d, min(cone(q, a, m, 0.05, 0.066), cone(q, m, e, 0.066, 0.06)));
      d = min(d, length(q - e) - 0.068);
    }
    d = smin(d, length(vec2(o + 0.09, q.z + 0.3)) - 0.042, 0.03);
    d = smin(d, length(vec2(o + 0.34, q.z + 0.66)) - 0.04, 0.03);
  }
  if (uSty == 1) {
    // 覆輪：石の縁を金属の壁で包む。上の縁に細かい粒（ミルグレイン）、裾にねじり
    vec2 w = abs(vec2(o - 0.06, q.z + 0.08)) - vec2(0.032, 0.2);
    d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.022;
    d = min(d, length(vec3(arc(v, floor(uPer / 0.115)) * 1.05, o - 0.075, q.z - 0.135)) - 0.05);
    float ph = atan(v.a, v.b) * floor(uPer / 0.16) + 1.0 * atan(q.z + 0.22, o - 0.15);
    d = min(d, (length(vec2(o - 0.15, q.z + 0.22)) - 0.062 - 0.012 * cos(ph * 1.0)) * 0.9);
    vec2 b = abs(vec2(max(o, 0.0) * 1.0, q.z + 0.3)) - vec2(0.1, 0.03); d = min(d, max(o - 0.12, abs(q.z + 0.3) - 0.035));
  }
  if (uSty == 2) {
    // 取り巻き：小さなダイヤの列の台。内と外の縁に粒
    vec2 w = abs(vec2(o - 0.235, q.z + 0.17)) - vec2(0.125, 0.05);
    d = min(d, length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.022);
    float N = floor(uPer * 1.22 / 0.262 + 0.5), t = arc(v, N), s = uPer / N * 0.5 - abs(t);
    float k = 1.22;
    d = min(d, length(vec3(s * k, o - 0.115, q.z + 0.075)) - 0.043);
    d = min(d, length(vec3(s * k, o - 0.352, q.z + 0.075)) - 0.043);
    d = min(d, length(vec2(o - 0.385, q.z + 0.17)) - 0.032);
  }
  vec2 r = vec2(d, 1.0);
  float g = uCab > 0 ? (length(q / uAbc) - 1.0) * 0.6 : max((o + max(q.z / uZ.x * 0.44, q.z / uZ.y * uRin)) * 0.68, q.z - uZ.x);
  if (uCab == 1) g = max(g, -q.z);
  if (g < r.x) r = vec2(g, 2.0);
  return r;
}
vec2 stone(vec3 p, int i) { vec3 q = uGR[i] * (p - uG[i].xyz); vec2 r = setting(q / uG[i].w); r.x *= uG[i].w; return r; }
void near(inout vec2 r, float d) { if (d < r.x) r = vec2(d, 1.0); }
`;
export const KINDS = {
  // 指輪：腕は上（石の側）へ向かって広がり、二股に割れて台座を抱える。二股の先に小さなダイヤ
  ring: `
vec2 map(vec3 p) {
  vec2 r = stone(p, 0);
  float a = abs(atan(p.x, p.y)), k = smoothstep(1.35, 0.28, a), R = 0.86 + 0.075 * k * k, l = length(p.xy) - R;
  float gap = (uSty == 1 ? 0.0 : 0.092) * smoothstep(1.0, 0.45, a), w = mix(0.062, uSty == 1 ? 0.12 : 0.03, k);
  vec2 q = vec2(l, max(abs(abs(p.z) - gap) - w, 0.0));
  float d = length(q * vec2(1.0, 1.0)) - mix(0.05, 0.046, k);
  if (uSty == 1) {
    // 覆輪の指輪：肩に縄目の縁
    float zz = abs(p.z) - w - 0.028; d = min(d, (length(vec2(l - 0.02, zz)) - 0.03 - 0.007 * cos(a * 64.0 + atan(zz, l - 0.02))) * 0.85);
  }
  near(r, d);
  return r;
}`,
  // 首飾り：鎖の輪を、首に掛けた線（uLoop の表。shape.js の drape）に沿って並べ、バチカン（通し輪）で石を下げる
  neck: `
float link(vec3 q, float odd) { if (odd > 0.5) q.yz = q.zy; float h = length(vec2(max(abs(q.x) - 0.026, 0.0), q.y)) - 0.03; return length(vec2(h, q.z)) - 0.0125; }
// uCh：鎖の面を後ろへ倒す角度・鎖の太さ・バチカンの大きさ・バチカンの高さ。uLp：表の半分の広さ・真ん中の高さ・一周の長さ
uniform sampler2D uLoop; uniform vec4 uCh; uniform vec3 uLp;
vec2 map(vec3 p) {
  vec2 r = stone(p, 0);
  float C = cos(uCh.x), S = sin(uCh.x), k = uCh.y, m = uCh.z;
  vec3 b = (p - vec3(0.0, uCh.w, 0.0)) / m, c = (b - vec3(0.0, 0.045, 0.0)) * m; c = vec3(c.x, c.y * C - c.z * S, c.y * S + c.z * C);
  vec2 u = (c.xy - vec2(0.0, uLp.y)) / (2.0 * uLp.x) + 0.5, e = clamp(u, 0.003, 0.997); vec4 v = texture(uLoop, e);
  float tube = length(vec2(abs(v.x) + length(u - e) * 2.0 * uLp.x, c.z)) - 0.05 * k;
  if (tube > 0.06) near(r, tube);
  else {
    float N = floor(uLp.z / (0.18 * k) + 0.5) * 2.0, a = atan(v.a, v.b) / (2.0 * PI) * N, id = floor(a + 0.5), d = 9.0;
    for (int i = -1; i <= 1; i++) { float j = id + float(i); d = min(d, link(vec3((a - j) / N * uLp.z, v.x, c.z) / k, mod(abs(j), 2.0))); }
    near(r, d * k);
  }
  // バチカン：上がすぼまった平たい輪
  float wz = 0.052 * (1.0 - 0.45 * smoothstep(-0.1, 0.13, b.y)), f = length(vec2(b.y * 0.72, b.z)) - 0.072;
  near(r, (length(max(abs(vec2(f, b.x)) - vec2(0.004, wz), 0.0)) - 0.014) * m);
  // 台座の上の小さな輪
  vec3 h = b + vec3(0.0, 0.135, 0.0); near(r, (length(vec2(length(h.xy) - 0.038, h.z)) - 0.015) * m);
  return r;
}`,
  // 耳飾り：2 つ 1 組。耳に通す針金の先に小さなダイヤ、その下に石
  ear: `
uniform vec4 uCh;
vec2 map(vec3 p) {
  int i = p.x < 0.0 ? 0 : 1; vec2 r = stone(p, i);
  vec3 g = uG[i].xyz; float s = uG[i].w, side = i == 0 ? -1.0 : 1.0;
  // もう片方の近くまで大きく進みすぎない
  r.x = min(r.x, abs(p.x) + 0.12);
  vec3 q = p - vec3(g.x, uCh.y, 0.0); q.xz *= rot(0.95 * side);
  // 上のダイヤの台
  vec3 u = uGR[i] * (p - vec3(g.x, uCh.x, 0.0)); float ur = length(u.xy);
  vec2 w = abs(vec2(ur - uCh.z * 0.98, u.z + 0.02)) - vec2(0.006, 0.05); near(r, length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.012);
  near(r, max(ur - uCh.z, abs(u.z + 0.075) - 0.012));
  // 石との間の輪
  float y0 = uCh.w; vec3 h = p - vec3(g.x, y0, 0.0); near(r, length(vec2(length(h.xy) - 0.04, h.z)) - 0.014);
  // 針金：ダイヤの裏から上へ伸び、後ろへ丸く回って下りる
  vec2 k = vec2(q.z + 0.17, q.y); float ar = k.y > 0.0 ? abs(length(k) - 0.17) : min(length(vec2(abs(k.x) - 0.17, max(0.0, -k.y - (k.x > 0.0 ? 0.2 : 0.5)))), 9.0);
  near(r, length(vec2(ar, q.x)) - 0.0165);
  near(r, length(vec3(q.x, k.y + 0.5, k.x + 0.17)) - 0.028);
  return r;
}` };
const MAIN = `
vec3 nrm(vec3 p) { vec2 e = vec2(0.0009, -0.0009); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
// skip：石をすり抜けて、奥の金属まで進む（石は別に描いて重ねる）
vec2 march(vec3 ro, vec3 rd, bool skip) { float t = 0.0; for (int i = 0; i < 170; i++) { vec3 p = ro + rd * t; vec2 h = map(p); if (skip && h.y > 1.5) { h.x = max(h.x, 0.006); } if (h.x < 0.0005) return vec2(t, h.y); t += h.x * 0.86; if (t > FAR) break; } return vec2(-1.0); }
vec3 ggx(vec3 n, float ro) { float a = ro * ro, u = rnd(), th = atan(a * sqrt(u / max(1e-5, 1.0 - u))), ph = rnd() * 2.0 * PI; vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); return normalize(n * cos(th) + (t * cos(ph) + b * sin(ph)) * sin(th)); }
// 石の表面までの長さ（石の形そのもの。爪が手前かどうかを決める）
float gemHit(vec3 ro, vec3 rd) {
  float best = 1e9;
  for (int i = 0; i < 2; i++) { if (i >= uNG) break;
    vec3 a = uGR[i] * (ro - uG[i].xyz) / uG[i].w, b = uGR[i] * rd / uG[i].w; float t0 = -1e9, t1 = 1e9;
    if (uCab > 0) { vec3 m = a / uAbc, n = b / uAbc; float A = dot(n, n), B = dot(m, n), C = dot(m, m) - 1.0, D = B * B - A * C; if (D < 0.0) continue; D = sqrt(D); t0 = (-B - D) / A; t1 = (-B + D) / A; if (uCab == 1) { float tz = -a.z / b.z; if (b.z < 0.0) t1 = min(t1, tz); else t0 = max(t0, tz); } }
    else for (int k = 0; k < 112; k++) { if (k >= uNPl) break; vec4 P = uPl[k]; float dn = dot(P.xyz, b), h = P.w - dot(P.xyz, a); if (dn < 0.0) t0 = max(t0, h / dn); else if (dn > 0.0) t1 = min(t1, h / dn); else if (h < 0.0) t1 = -1e9; }
    if (t0 < t1) best = min(best, t0);
  }
  for (int i = 0; i < 48; i++) { if (i >= uNM) break; vec3 n = uMn[i]; vec4 c = uM[i]; float t = dot(c.xyz + n * c.w * 0.2 - ro, n) / dot(rd, n); vec3 h = ro + rd * t - c.xyz; h -= n * dot(h, n); if (dot(h, h) < c.w * c.w) best = min(best, t); }
  return best;
}
void main() {
  rs = hashu(uint(gl_FragCoord.x) + 4096u * uint(gl_FragCoord.y) + 16777619u * uint(uSeed + 1)) | 1u; rnd(); rnd();
  o0 = o1 = vec4(0.0);
  vec2 q = (gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5 * uRes) / uRes.y * 2.0;
  vec3 w = normalize(uTgt - uCam), u = normalize(cross(w, vec3(0, 1, 0))), v = cross(u, w), ro = uCam, rd = normalize(w + (u * q.x + v * q.y) * uFov);
  vec3 Lg = vec3(0.0), Ls = vec3(0.0), Tg = vec3(1.0), Ts = vec3(1.0);
  vec2 h = march(ro, rd, true); if (h.x < 0.0) return;
  // 石に隠れる金属は、縁の画素にしか出ないので 1 回の跳ね返りで済ませる
  float front = step(h.x, gemHit(ro, rd)); int last = front > 0.5 ? 5 : 1;
  for (int b = 0; b < 6; b++) {
    vec3 p = ro + rd * h.x, n = nrm(p);
    if (h.y > 1.5) { float k = max(0.0, -dot(n, rd)); vec3 e = uGemC * (0.12 + 0.5 * k * k) + 0.25 * pow(1.0 - k, 4.0); Lg += Tg * e; Ls += Ts * e; break; }
    if (dot(n, rd) > 0.0) n = normalize(n - 1.01 * dot(n, rd) * rd);
    float f = pow(1.0 - max(0.0, -dot(n, rd)), 5.0), s = noise(p * 26.0);
    vec3 hv = ggx(n, 0.085 + 0.045 * s); rd = reflect(rd, hv); if (dot(rd, n) < 0.0) rd = reflect(rd, n);
    vec3 cg = vec3(1.0, 0.64, 0.22), cs = vec3(0.9, 0.915, 0.94);
    Tg *= cg + (1.0 - cg) * f; Ts *= cs + (1.0 - cs) * f;
    if (b == last) { vec3 e = env(rd); Lg += Tg * (e + TENTG(rd)); Ls += Ts * (e * 0.92 + TENTS(rd)); break; }
    ro = p + n * 0.0025; h = march(ro, rd, false);
    if (h.x < 0.0) { vec3 e = env(rd); Lg += Tg * (e + TENTG(rd)); Ls += Ts * (e * 0.92 + TENTS(rd)); break; }
  }
  o0 = vec4(min(Lg, vec3(7.0)), 1.0); o1 = vec4(min(Ls, vec3(7.0)), front);
}`;
// far：カメラからの、描く限り
export const fragOf = (kind, OX, far) => `${HEAD}\n#define FAR ${far.toFixed(1)}\n${SETTING(OX)}${KINDS[kind]}${MAIN}`;
